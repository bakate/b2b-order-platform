import type { Order } from "../../domain/order";

export type OrderRepository = {
	save(params: { readonly order: Order }): Promise<void>;
	findByCustomerId(params: {
		readonly customerId: string;
	}): Promise<ReadonlyArray<Order>>;
};
