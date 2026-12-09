import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { authProblems } from "#src/modules/auth/presentation/http/auth-problems";
import { catalogSeed } from "#src/modules/catalog/infrastructure/persistence/catalog-seed";
import { orderProblems } from "#src/modules/orders/presentation/http/order-problems";
import { requestProblems } from "#src/shared/presentation/problem-details";
import {
	createSystemUnderTest,
	type SystemUnderTest,
} from "./create-system-under-test";

const [coffee, tea] = catalogSeed;
const unknownProductId = "99999999-9999-4999-8999-999999999999";

describe("Orders HTTP API", () => {
	let system: SystemUnderTest;

	beforeEach(async () => {
		system = await createSystemUnderTest();
	});

	afterEach(async () => {
		await system.close();
	});

	const signedInCustomer = async (email: string) => {
		await system.signUpCustomer({ email });

		return system.signInAs({ email });
	};

	it("Given the seeded catalog, when products are listed, then every active product is returned by name", async () => {
		const response = await system.listProducts();

		expect(response.status).toBe(200);
		expect(
			response.body.products.map(({ sku }: { sku: string }) => sku),
		).toEqual(
			catalogSeed
				.toSorted((left, right) => left.name.localeCompare(right.name))
				.map(({ sku }) => sku),
		);
	});

	it("Given no session, when orders are listed, then authentication is required", async () => {
		const response = await system.listOrdersAnonymously();

		expect(response.status).toBe(401);
		expect(response.body.type).toBe(authProblems.unauthenticated.type);
	});

	it("Given a signed-in customer, when they order, then the order is priced from the catalog and only that customer sees it", async () => {
		if (coffee === undefined || tea === undefined) {
			throw new Error("The catalog seed needs two products.");
		}
		const customer = await signedInCustomer("buyer@acme.test");
		const otherCustomer = await signedInCustomer("other@acme.test");

		const response = await customer.createOrder([
			{ productId: tea.id, quantity: 1 },
			{ productId: coffee.id, quantity: 2 },
		]);

		expect(response.status).toBe(201);
		expect(response.body.order).toMatchObject({
			status: "submitted",
			currency: "EUR",
			totalCents: coffee.unitPriceCents * 2 + tea.unitPriceCents,
		});
		expect((await customer.listOrders()).body.orders).toEqual([
			response.body.order,
		]);
		expect((await otherCustomer.listOrders()).body.orders).toEqual([]);
	});

	it("Given an unknown product, when a customer orders it, then the order is rejected as unprocessable", async () => {
		const customer = await signedInCustomer("buyer@acme.test");

		const response = await customer.createOrder([
			{ productId: unknownProductId, quantity: 1 },
		]);

		expect(response.status).toBe(422);
		expect(response.body.type).toBe(orderProblems.productNotFound.type);
		expect((await customer.listOrders()).body.orders).toEqual([]);
	});

	it("Given a zero quantity, when a customer orders, then the problem points at the quantity", async () => {
		const customer = await signedInCustomer("buyer@acme.test");

		const response = await customer.sendOrderBody({
			lines: [{ productId: coffee?.id, quantity: 0 }],
		});

		expect(response.status).toBe(400);
		expect(response.body).toMatchObject({ type: requestProblems.invalid.type });
		expect(response.body.errors).toEqual([
			{
				in: "body",
				pointer: "/lines/0/quantity",
				code: "too_small",
				params: { minimum: 0 },
			},
		]);
	});
});
