import type { Order } from "#src/modules/orders/domain/order";

export type OrderRepository = {
	save(params: { readonly order: Order }): Promise<void>;
	findByCustomerId(params: {
		readonly customerId: string;
	}): Promise<ReadonlyArray<Order>>;
};
