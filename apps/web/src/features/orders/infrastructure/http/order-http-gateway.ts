import { z } from "zod";

import type {
	AuthControllerSessionData,
	AuthControllerSignInData,
	AuthControllerSignUpData,
	CatalogControllerListData,
	OrdersControllerCreateData,
	OrdersControllerListData,
} from "../../../../generated/api/types.gen";
import type {
	CartLine,
	GatewayResult,
	OrderGateway,
	SignInCommand,
	SignUpCommand,
} from "../../application/ports/order-gateway";
import {
	authCustomerResponseSchema,
	authSessionResponseSchema,
	type Customer,
	createOrderResponseSchema,
	listOrdersResponseSchema,
	listProductsResponseSchema,
	type Order,
	type Product,
} from "../../model/order-workspace";

const signUpUrl = "/api/auth/sign-up" satisfies AuthControllerSignUpData["url"];
const signInUrl = "/api/auth/sign-in" satisfies AuthControllerSignInData["url"];
const sessionUrl =
	"/api/auth/session" satisfies AuthControllerSessionData["url"];
const productsUrl = "/api/products" satisfies CatalogControllerListData["url"];
const ordersUrl = "/api/orders" satisfies OrdersControllerListData["url"];

const apiErrorSchema = z.object({
	error: z.object({ message: z.string() }),
});

export class OrderHttpGateway implements OrderGateway {
	async signUp(command: SignUpCommand): Promise<GatewayResult<Customer>> {
		return request({
			url: signUpUrl,
			body: command satisfies AuthControllerSignUpData["body"],
			schema: authCustomerResponseSchema.transform(({ customer }) => customer),
		});
	}

	async signIn(command: SignInCommand): Promise<GatewayResult<Customer>> {
		return request({
			url: signInUrl,
			body: command satisfies AuthControllerSignInData["body"],
			schema: authCustomerResponseSchema.transform(({ customer }) => customer),
		});
	}

	async getCurrentCustomer(): Promise<GatewayResult<Customer | null>> {
		return request({
			url: sessionUrl,
			schema: authSessionResponseSchema.transform(({ customer }) => customer),
		});
	}

	async listProducts(): Promise<GatewayResult<ReadonlyArray<Product>>> {
		return request({
			url: productsUrl,
			schema: listProductsResponseSchema.transform(({ products }) => products),
		});
	}

	async listOrders(): Promise<GatewayResult<ReadonlyArray<Order>>> {
		return request({
			url: ordersUrl,
			schema: listOrdersResponseSchema.transform(({ orders }) => orders),
		});
	}

	async createOrder({
		lines,
	}: {
		readonly lines: ReadonlyArray<CartLine>;
	}): Promise<GatewayResult<Order>> {
		return request({
			url: ordersUrl,
			body: { lines: [...lines] } satisfies OrdersControllerCreateData["body"],
			schema: createOrderResponseSchema.transform(({ order }) => order),
		});
	}
}

/** Sends a POST when a body is given, otherwise a GET. */
const request = async <TValue>({
	url,
	body,
	schema,
}: {
	readonly url: string;
	readonly body?: unknown;
	readonly schema: z.ZodType<TValue>;
}): Promise<GatewayResult<TValue>> => {
	try {
		const response = await fetch(
			url,
			body === undefined
				? {}
				: {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(body),
					},
		);
		const responseBody: unknown = await response.json();

		if (!response.ok) {
			const apiError = apiErrorSchema.safeParse(responseBody);

			return failure(
				apiError.success ? apiError.data.error.message : "Request failed.",
			);
		}

		const result = schema.safeParse(responseBody);

		return result.success
			? { success: true, value: result.data }
			: failure("Order API returned an invalid response.");
	} catch {
		return failure("Order API is unavailable.");
	}
};

const failure = (message: string): GatewayResult<never> => ({
	success: false,
	error: { message },
});
