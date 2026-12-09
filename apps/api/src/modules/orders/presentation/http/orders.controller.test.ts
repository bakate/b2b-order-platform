import { ConfigService } from "@nestjs/config";
import { describe, expect, it } from "vitest";
import { GetCurrentCustomerUseCase } from "#src/modules/auth/application/use-cases/get-current-customer.use-case";
import { SignInUseCase } from "#src/modules/auth/application/use-cases/sign-in.use-case";
import { SignUpUseCase } from "#src/modules/auth/application/use-cases/sign-up.use-case";
import { InMemoryCustomerRepository } from "#src/modules/auth/infrastructure/persistence/in-memory-customer.repository";
import { InMemorySessionRepository } from "#src/modules/auth/infrastructure/persistence/in-memory-session.repository";
import { SessionAuthenticator } from "#src/modules/auth/presentation/http/session-authenticator";
import { catalogSeed } from "#src/modules/catalog/infrastructure/persistence/catalog-seed";
import { InMemoryProductRepository } from "#src/modules/catalog/infrastructure/persistence/in-memory-product.repository";
import { CreateOrderUseCase } from "#src/modules/orders/application/use-cases/create-order.use-case";
import { ListOrdersUseCase } from "#src/modules/orders/application/use-cases/list-orders.use-case";
import { InMemoryOrderRepository } from "#src/modules/orders/infrastructure/persistence/in-memory-order.repository";
import { createSequentialIdGenerator } from "#src/shared/application/testing/sequential-id-generator";
import { createTestClock } from "#src/shared/application/testing/test-clock";
import { OrdersController } from "./orders.controller";

const request = {
	lines: [{ productId: catalogSeed[0]?.id ?? "", quantity: 1 }],
};

describe("OrdersController", () => {
	it.each([
		undefined,
		"session=unknown",
	])("rejects visitors without a valid session (cookie: %s)", async (cookie) => {
		const { controller } = createSystemUnderTest();

		await expect(controller.create(cookie, request)).rejects.toMatchObject({
			status: 401,
		});
		await expect(controller.list(cookie)).rejects.toMatchObject({
			status: 401,
		});
	});

	it("assigns the order to the signed-in customer and hides it from others", async () => {
		const { controller, signInAs } = createSystemUnderTest();
		const customer = await signInAs("buyer@acme.test");
		const otherCustomer = await signInAs("other@acme.test");

		const { order } = await controller.create(customer.cookie, request);

		expect(order.customerId).toBe(customer.customerId);
		expect((await controller.list(customer.cookie)).orders).toEqual([order]);
		expect((await controller.list(otherCustomer.cookie)).orders).toEqual([]);
	});
});

const createSystemUnderTest = () => {
	const customerRepository = new InMemoryCustomerRepository();
	const sessionRepository = new InMemorySessionRepository();
	const orderRepository = new InMemoryOrderRepository();
	const productRepository = new InMemoryProductRepository();

	const clock = createTestClock({ now: new Date("2026-01-01T00:00:00Z") });
	const idGenerator = createSequentialIdGenerator();

	return {
		controller: new OrdersController(
			new CreateOrderUseCase({
				productRepository,
				orderRepository,
				clock,
				idGenerator,
			}),
			new ListOrdersUseCase({ orderRepository }),
			new SessionAuthenticator(
				new GetCurrentCustomerUseCase({
					customerRepository,
					sessionRepository,
					clock,
				}),
				new ConfigService({ AUTH_SESSION_COOKIE_NAME: "session" }),
			),
		),
		signInAs: async (email: string) => {
			const password = "correct-horse";
			await new SignUpUseCase({
				customerRepository,
				clock,
				idGenerator,
			}).execute({
				companyName: "Acme",
				email,
				password,
			});
			const result = await new SignInUseCase({
				customerRepository,
				sessionRepository,
				sessionTtlDays: 7,
				clock,
				idGenerator,
			}).execute({ email, password });

			if (!result.success) {
				throw new Error(result.error.message);
			}

			return {
				cookie: `session=${result.value.sessionToken}`,
				customerId: result.value.customer.id,
			};
		},
	};
};
