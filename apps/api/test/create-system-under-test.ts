import "reflect-metadata";

import { Test } from "@nestjs/testing";
import type { Pool } from "pg";
import request from "supertest";

import { configureApp } from "#src/app.setup";
import { AppModule } from "#src/modules/app.module";
import {
	AUTH_CONTROLLER_PATH,
	authRoutes,
} from "#src/modules/auth/presentation/http/auth-routes";
import { CATALOG_CONTROLLER_PATH } from "#src/modules/catalog/presentation/http/catalog-routes";
import { ORDERS_CONTROLLER_PATH } from "#src/modules/orders/presentation/http/order-routes";
import { CLOCK, type Clock } from "#src/shared/application/ports/clock";
import { DATABASE_POOL } from "#src/shared/infrastructure/database/database.module";
import { REQUEST_ID_HEADER } from "#src/shared/infrastructure/logging/request-id";
import {
	API_GLOBAL_PREFIX,
	HEALTH_CONTROLLER_PATH,
} from "#src/shared/presentation/api-routes";

const millisecondsPerDay = 24 * 60 * 60 * 1000;
const authRoute = `/${API_GLOBAL_PREFIX}/${AUTH_CONTROLLER_PATH}`;
const productsRoute = `/${API_GLOBAL_PREFIX}/${CATALOG_CONTROLLER_PATH}`;
const ordersRoute = `/${API_GLOBAL_PREFIX}/${ORDERS_CONTROLLER_PATH}`;
const healthRoute = `/${API_GLOBAL_PREFIX}/${HEALTH_CONTROLLER_PATH}`;

export const customerPassword = "correct-horse";

type OrderLineRequest = {
	readonly productId: string;
	readonly quantity: number;
};

export async function createSystemUnderTest() {
	// Starts at the real time: the client drops a session cookie whose Expires is already past.
	let currentTime = new Date();
	const clock: Clock = { now: () => new Date(currentTime) };

	const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
		.overrideProvider(CLOCK)
		.useValue(clock)
		.compile();
	const app = moduleRef.createNestApplication({ bufferLogs: true });
	configureApp({ app });
	await app.init();

	// The catalog is seeded by db:migrate and stays; every other table starts empty.
	const pool = app.get<Pool | null>(DATABASE_POOL);
	await pool?.query(
		"TRUNCATE TABLE order_lines, orders, auth_sessions, customers",
	);

	const http = () => request(app.getHttpServer());

	const signUp = (body: object) =>
		http().post(`${authRoute}/${authRoutes.signUp}`).send(body);

	// An agent keeps the session cookie between requests, like a browser.
	const signInAs = async ({ email }: { readonly email: string }) => {
		const agent = request.agent(app.getHttpServer());
		const response = await agent
			.post(`${authRoute}/${authRoutes.signIn}`)
			.send({ email, password: customerPassword });

		const [sessionCookie = ""] =
			response.headers["set-cookie"]?.[0]?.split(";") ?? [];

		return {
			response,
			sessionCookie,
			getSession: () => agent.get(`${authRoute}/${authRoutes.session}`),
			signOut: () => agent.post(`${authRoute}/${authRoutes.signOut}`),
			createOrder: (lines: ReadonlyArray<OrderLineRequest>) =>
				agent.post(ordersRoute).send({ lines }),
			sendOrderBody: (body: object) => agent.post(ordersRoute).send(body),
			listOrders: () => agent.get(ordersRoute),
		};
	};

	return {
		signUp,
		signUpCustomer: ({ email }: { readonly email: string }) =>
			signUp({ companyName: "Acme", email, password: customerPassword }),
		signIn: (body: object) =>
			http().post(`${authRoute}/${authRoutes.signIn}`).send(body),
		signInAs,
		passTime: ({ days }: { readonly days: number }) => {
			currentTime = new Date(currentTime.getTime() + days * millisecondsPerDay);
		},
		listProducts: () => http().get(productsRoute),
		listOrdersAnonymously: () => http().get(ordersRoute),
		getSessionWithCookie: (cookie: string) =>
			http().get(`${authRoute}/${authRoutes.session}`).set("cookie", cookie),
		requestUnknownRoute: () => http().get(`/${API_GLOBAL_PREFIX}/unknown`),
		checkHealth: ({ requestId }: { readonly requestId?: string } = {}) =>
			requestId === undefined
				? http().get(healthRoute)
				: http().get(healthRoute).set(REQUEST_ID_HEADER, requestId),
		close: () => app.close(),
	};
}

export type SystemUnderTest = Awaited<ReturnType<typeof createSystemUnderTest>>;
