import { assertEvent, assign, fromPromise, setup } from "xstate";

import type { Customer, Order, Product } from "../../model/order-workspace";
import type {
	CartLine,
	GatewayResult,
	OrderGateway,
	SignInCommand,
	SignUpCommand,
} from "../ports/order-gateway";

type OrderWorkspaceContext = {
	readonly customer: Customer | null;
	readonly products: ReadonlyArray<Product>;
	readonly orders: ReadonlyArray<Order>;
	readonly cartLines: ReadonlyArray<CartLine>;
	readonly errorMessage: string | null;
	readonly noticeMessage: string | null;
	readonly orderGateway: OrderGateway;
};

type GatewayInput = {
	readonly orderGateway: OrderGateway;
};

type OrderWorkspaceEvent =
	| ({ readonly type: "AUTH.SIGN_UP" } & SignUpCommand)
	| ({ readonly type: "AUTH.SIGN_IN" } & SignInCommand)
	| ({ readonly type: "CART.SET_QUANTITY" } & CartLine)
	| { readonly type: "ORDER.SUBMIT" }
	| { readonly type: "ORDERS.RELOAD" };

type Workspace = Pick<OrderWorkspaceContext, "orders" | "products">;

const loadWorkspace = async ({
	orderGateway,
}: GatewayInput): Promise<GatewayResult<Workspace>> => {
	const [products, orders] = await Promise.all([
		orderGateway.listProducts(),
		orderGateway.listOrders(),
	]);

	if (!products.success) {
		return products;
	}

	if (!orders.success) {
		return orders;
	}

	return {
		success: true,
		value: { products: products.value, orders: orders.value },
	};
};

const getErrorMessage = (result: GatewayResult<unknown>): string | null =>
	result.success ? null : result.error.message;

export const orderWorkspaceMachine = setup({
	types: {
		context: {} as OrderWorkspaceContext,
		events: {} as OrderWorkspaceEvent,
		input: {} as GatewayInput,
	},
	actors: {
		checkSession: fromPromise(({ input }: { readonly input: GatewayInput }) =>
			input.orderGateway.getCurrentCustomer(),
		),
		signUp: fromPromise(
			({
				input,
			}: {
				readonly input: GatewayInput & { readonly command: SignUpCommand };
			}) => input.orderGateway.signUp(input.command),
		),
		signIn: fromPromise(
			({
				input,
			}: {
				readonly input: GatewayInput & { readonly command: SignInCommand };
			}) => input.orderGateway.signIn(input.command),
		),
		loadWorkspace: fromPromise(({ input }: { readonly input: GatewayInput }) =>
			loadWorkspace(input),
		),
		submitOrder: fromPromise(
			({
				input,
			}: {
				readonly input: GatewayInput & {
					readonly lines: ReadonlyArray<CartLine>;
				};
			}) => input.orderGateway.createOrder({ lines: input.lines }),
		),
	},
	actions: {
		assignUnexpectedError: assign({
			errorMessage: "Unexpected application error.",
		}),
		clearMessages: assign({ errorMessage: null, noticeMessage: null }),
		assignCartLineQuantity: assign(({ context, event }) => {
			assertEvent(event, "CART.SET_QUANTITY");
			const { productId, quantity } = event;
			const otherLines = context.cartLines.filter(
				(line) => line.productId !== productId,
			);

			return {
				cartLines:
					quantity > 0 ? [...otherLines, { productId, quantity }] : otherLines,
			};
		}),
	},
}).createMachine({
	id: "orderWorkspace",
	context: ({ input }) => ({
		customer: null,
		products: [],
		orders: [],
		cartLines: [],
		errorMessage: null,
		noticeMessage: null,
		orderGateway: input.orderGateway,
	}),
	initial: "checkingSession",
	states: {
		checkingSession: {
			tags: ["loading"],
			invoke: {
				src: "checkSession",
				input: ({ context }) => ({ orderGateway: context.orderGateway }),
				onDone: [
					{
						guard: ({ event }) =>
							event.output.success && event.output.value !== null,
						target: "loadingWorkspace",
						actions: assign(({ event }) =>
							event.output.success ? { customer: event.output.value } : {},
						),
					},
					{
						target: "unauthenticated",
						actions: assign({
							errorMessage: ({ event }) => getErrorMessage(event.output),
						}),
					},
				],
				onError: {
					target: "unauthenticated",
					actions: "assignUnexpectedError",
				},
			},
		},
		unauthenticated: {
			on: {
				"AUTH.SIGN_UP": { target: "signingUp", actions: "clearMessages" },
				"AUTH.SIGN_IN": { target: "signingIn", actions: "clearMessages" },
			},
		},
		signingUp: {
			tags: ["submitting"],
			invoke: {
				src: "signUp",
				input: ({ context, event }) => {
					assertEvent(event, "AUTH.SIGN_UP");
					const { companyName, email, password } = event;

					return {
						orderGateway: context.orderGateway,
						command: { companyName, email, password },
					};
				},
				onDone: {
					target: "unauthenticated",
					actions: assign({
						errorMessage: ({ event }) => getErrorMessage(event.output),
						noticeMessage: ({ event }) =>
							event.output.success
								? "Account created. Sign in to continue."
								: null,
					}),
				},
				onError: {
					target: "unauthenticated",
					actions: "assignUnexpectedError",
				},
			},
		},
		signingIn: {
			tags: ["submitting"],
			invoke: {
				src: "signIn",
				input: ({ context, event }) => {
					assertEvent(event, "AUTH.SIGN_IN");
					const { email, password } = event;

					return {
						orderGateway: context.orderGateway,
						command: { email, password },
					};
				},
				onDone: [
					{
						guard: ({ event }) => event.output.success,
						target: "loadingWorkspace",
						actions: assign(({ event }) =>
							event.output.success ? { customer: event.output.value } : {},
						),
					},
					{
						target: "unauthenticated",
						actions: assign({
							errorMessage: ({ event }) => getErrorMessage(event.output),
						}),
					},
				],
				onError: {
					target: "unauthenticated",
					actions: "assignUnexpectedError",
				},
			},
		},
		loadingWorkspace: {
			tags: ["loading"],
			invoke: {
				src: "loadWorkspace",
				input: ({ context }) => ({ orderGateway: context.orderGateway }),
				onDone: {
					target: "ready",
					actions: assign(({ event }) => ({
						...(event.output.success ? event.output.value : {}),
						errorMessage: getErrorMessage(event.output),
					})),
				},
				onError: {
					target: "ready",
					actions: "assignUnexpectedError",
				},
			},
		},
		ready: {
			on: {
				"CART.SET_QUANTITY": { actions: "assignCartLineQuantity" },
				"ORDER.SUBMIT": { target: "submittingOrder", actions: "clearMessages" },
				"ORDERS.RELOAD": { target: "loadingWorkspace" },
			},
		},
		submittingOrder: {
			tags: ["submitting"],
			invoke: {
				src: "submitOrder",
				input: ({ context }) => ({
					orderGateway: context.orderGateway,
					lines: context.cartLines,
				}),
				onDone: [
					{
						guard: ({ event }) => event.output.success,
						target: "loadingWorkspace",
						actions: assign({ cartLines: [] }),
					},
					{
						target: "ready",
						actions: assign({
							errorMessage: ({ event }) => getErrorMessage(event.output),
						}),
					},
				],
				onError: {
					target: "ready",
					actions: "assignUnexpectedError",
				},
			},
		},
	},
});
