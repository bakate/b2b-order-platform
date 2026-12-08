import type { Customer, Order, Product } from "../../model/order-workspace";

export type GatewayResult<TValue> =
	| {
			readonly success: true;
			readonly value: TValue;
	  }
	| {
			readonly success: false;
			readonly error: { readonly message: string };
	  };

export type SignInCommand = {
	readonly email: string;
	readonly password: string;
};

export type SignUpCommand = SignInCommand & {
	readonly companyName: string;
};

export type CartLine = {
	readonly productId: string;
	readonly quantity: number;
};

export type OrderGateway = {
	signUp(command: SignUpCommand): Promise<GatewayResult<Customer>>;
	signIn(command: SignInCommand): Promise<GatewayResult<Customer>>;
	/** Returns null when nobody is signed in. */
	getCurrentCustomer(): Promise<GatewayResult<Customer | null>>;
	listProducts(): Promise<GatewayResult<ReadonlyArray<Product>>>;
	listOrders(): Promise<GatewayResult<ReadonlyArray<Order>>>;
	createOrder(params: {
		readonly lines: ReadonlyArray<CartLine>;
	}): Promise<GatewayResult<Order>>;
};
