import { describe, expect, it } from "vitest";
import { createActor, waitFor } from "xstate";

import {
	customerSchema,
	type Order,
	orderSchema,
	productSchema,
} from "../../model/order-workspace";
import type { OrderGateway } from "../ports/order-gateway";
import { orderWorkspaceMachine } from "./order-workspace.machine";

const credentials = { email: "buyer@acme.test", password: "correct-horse" };
const customer = customerSchema.parse({
	id: "6f0dfd9f-6b6e-4918-9312-8c0f7f54631d",
	companyName: "Acme",
	email: credentials.email,
	createdAt: "2026-01-01T00:00:00Z",
});
const coffee = productSchema.parse({
	id: "11111111-1111-4111-8111-111111111111",
	sku: "COFFEE-1KG",
	name: "Coffee",
	unitPriceCents: 1890,
	currency: "EUR",
});

describe("orderWorkspaceMachine", () => {
	it("asks visitors without a session to sign in", async () => {
		const { settle } = startWorkspace();

		const snapshot = await settle();

		expect(snapshot.value).toBe("unauthenticated");
		expect(snapshot.context.errorMessage).toBeNull();
	});

	it("restores the workspace of a customer who is already signed in", async () => {
		const { settle } = startWorkspace({
			getCurrentCustomer: async () => ({ success: true, value: customer }),
		});

		const snapshot = await settle();

		expect(snapshot.value).toBe("ready");
		expect(snapshot.context).toMatchObject({ customer, products: [coffee] });
	});

	it("confirms a new account without reporting an error", async () => {
		const { actor, settle } = startWorkspace();
		await settle();

		actor.send({ type: "AUTH.SIGN_UP", companyName: "Acme", ...credentials });
		const snapshot = await settle();

		expect(snapshot.value).toBe("unauthenticated");
		expect(snapshot.context).toMatchObject({
			noticeMessage: "Account created. Sign in to continue.",
			errorMessage: null,
		});
	});

	it("shows why a sign-in was refused", async () => {
		const { actor, settle } = startWorkspace({
			signIn: async () => ({
				success: false,
				error: { message: "Email or password is invalid." },
			}),
		});
		await settle();

		actor.send({ type: "AUTH.SIGN_IN", ...credentials });
		const snapshot = await settle();

		expect(snapshot.value).toBe("unauthenticated");
		expect(snapshot.context.errorMessage).toBe("Email or password is invalid.");
	});

	it("empties the cart and lists the order once it is submitted", async () => {
		const { actor, settle } = startWorkspace();
		await settle();
		actor.send({ type: "AUTH.SIGN_IN", ...credentials });
		await settle();

		actor.send({
			type: "CART.SET_QUANTITY",
			productId: coffee.id,
			quantity: 2,
		});
		actor.send({ type: "ORDER.SUBMIT" });
		const snapshot = await settle();

		expect(snapshot.value).toBe("ready");
		expect(snapshot.context.cartLines).toEqual([]);
		expect(snapshot.context.orders).toMatchObject([{ totalCents: 3780 }]);
	});

	it("keeps the cart when the order is refused", async () => {
		const { actor, settle } = startWorkspace({
			createOrder: async () => ({
				success: false,
				error: { message: "Order total is too large." },
			}),
		});
		await settle();
		actor.send({ type: "AUTH.SIGN_IN", ...credentials });
		await settle();

		actor.send({
			type: "CART.SET_QUANTITY",
			productId: coffee.id,
			quantity: 2,
		});
		actor.send({ type: "ORDER.SUBMIT" });
		const snapshot = await settle();

		expect(snapshot.context.errorMessage).toBe("Order total is too large.");
		expect(snapshot.context.cartLines).toEqual([
			{ productId: coffee.id, quantity: 2 },
		]);
	});
});

const startWorkspace = (overrides: Partial<OrderGateway> = {}) => {
	const orders: Array<Order> = [];
	const orderGateway: OrderGateway = {
		signUp: async () => ({ success: true, value: customer }),
		signIn: async () => ({ success: true, value: customer }),
		getCurrentCustomer: async () => ({ success: true, value: null }),
		listProducts: async () => ({ success: true, value: [coffee] }),
		listOrders: async () => ({ success: true, value: [...orders] }),
		createOrder: async () => {
			const order = orderSchema.parse({
				id: "7885f120-9036-4534-9f2d-a9cea4cd84f7",
				customerId: customer.id,
				status: "submitted",
				totalCents: 3780,
				currency: "EUR",
				lines: [],
				createdAt: "2026-01-01T00:00:00Z",
			});
			orders.push(order);

			return { success: true, value: order };
		},
		...overrides,
	};
	const actor = createActor(orderWorkspaceMachine, { input: { orderGateway } });
	actor.start();

	return {
		actor,
		settle: () =>
			waitFor(
				actor,
				(state) => !state.hasTag("loading") && !state.hasTag("submitting"),
			),
	};
};
