import { describe, expect, it } from "vitest";
import type { ProductRepository } from "#src/modules/catalog/application/ports/product-repository.port";
import { Product } from "#src/modules/catalog/domain/product";
import type { OrderRepository } from "#src/modules/orders/application/ports/order-repository.port";
import type { Order } from "#src/modules/orders/domain/order";
import { createSequentialIdGenerator } from "#src/shared/application/testing/sequential-id-generator";
import { createTestClock } from "#src/shared/application/testing/test-clock";
import { CreateOrderUseCase } from "./create-order.use-case";
import { ListOrdersUseCase } from "./list-orders.use-case";

const coffeeId = "aaaaaaaa-1111-4111-8111-111111111111";
const teaId = "bbbbbbbb-2222-4222-8222-222222222222";
const dollarCupsId = "cccccccc-3333-4333-8333-333333333333";

describe("customer orders", () => {
	it("prices the order from the catalog and lists it for its customer only", async () => {
		const { createOrder, listOrders } = createUseCases();

		const result = await createOrder.execute({
			customerId: "customer-1",
			lines: [
				{ productId: coffeeId, quantity: 2 },
				{ productId: teaId, quantity: 1 },
			],
		});

		expect(result).toMatchObject({
			success: true,
			value: {
				status: "submitted",
				totalCents: 4730,
				currency: "EUR",
				lines: [
					{ sku: "COFFEE-1KG", lineTotalCents: 3780 },
					{ sku: "TEA-200G", lineTotalCents: 950 },
				],
			},
		});
		expect(await listOrders.execute({ customerId: "customer-1" })).toHaveLength(
			1,
		);
		expect(await listOrders.execute({ customerId: "customer-2" })).toEqual([]);
	});

	it.each([
		{ code: "EMPTY_ORDER", lines: [] },
		{ code: "INVALID_QUANTITY", lines: [{ productId: coffeeId, quantity: 0 }] },
		{
			code: "INVALID_QUANTITY",
			lines: [{ productId: coffeeId, quantity: 1_200_000 }],
		},
		{
			code: "MIXED_CURRENCIES",
			lines: [
				{ productId: coffeeId, quantity: 1 },
				{ productId: dollarCupsId, quantity: 1 },
			],
		},
		{
			code: "PRODUCT_NOT_FOUND",
			lines: [
				{ productId: coffeeId, quantity: 1 },
				{ productId: "unknown", quantity: 1 },
			],
		},
	])("rejects an order with $code without saving it", async ({
		code,
		lines,
	}) => {
		const { createOrder, listOrders } = createUseCases();

		const result = await createOrder.execute({
			customerId: "customer-1",
			lines,
		});

		expect(result).toMatchObject({ success: false, error: { code } });
		expect(await listOrders.execute({ customerId: "customer-1" })).toEqual([]);
	});

	it("never invents a price when the product id differs only by case", async () => {
		const { createOrder } = createUseCases();

		const result = await createOrder.execute({
			customerId: "customer-1",
			lines: [{ productId: coffeeId.toUpperCase(), quantity: 1 }],
		});

		expect(result).toMatchObject({
			success: false,
			error: { code: "PRODUCT_NOT_FOUND" },
		});
	});
});

const createUseCases = () => {
	const orderRepository = createOrderRepository();

	return {
		createOrder: new CreateOrderUseCase({
			productRepository: createProductRepository(),
			orderRepository,
			clock: createTestClock({ now: new Date("2026-01-01T00:00:00Z") }),
			idGenerator: createSequentialIdGenerator(),
		}),
		listOrders: new ListOrdersUseCase({ orderRepository }),
	};
};

const createProductRepository = (): ProductRepository => {
	const products = [
		{ id: coffeeId, sku: "COFFEE-1KG", unitPriceCents: 1890, currency: "EUR" },
		{ id: teaId, sku: "TEA-200G", unitPriceCents: 950, currency: "EUR" },
		{ id: dollarCupsId, sku: "CUPS-100", unitPriceCents: 720, currency: "USD" },
	].map((product) =>
		Product.fromPersistence({ ...product, name: product.sku }),
	);

	return {
		async findAllActive() {
			return products;
		},
		// Like PostgreSQL, compares UUIDs without case sensitivity.
		async findActiveByIds({ productIds }) {
			const ids = productIds.map((productId) => productId.toLowerCase());

			return products.filter((product) => ids.includes(product.id));
		},
	};
};

const createOrderRepository = (): OrderRepository => {
	const orders: Array<Order> = [];

	return {
		async save({ order }) {
			orders.push(order);
		},
		async findByCustomerId({ customerId }) {
			return orders.filter((order) => order.customerId === customerId);
		},
	};
};
