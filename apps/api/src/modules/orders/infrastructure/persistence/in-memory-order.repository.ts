import type { OrderRepository } from "#src/modules/orders/application/ports/order-repository.port";
import type { Order } from "#src/modules/orders/domain/order";

const mostRecentFirst = (left: Order, right: Order): number =>
	right.createdAt.getTime() - left.createdAt.getTime();

export class InMemoryOrderRepository implements OrderRepository {
	private readonly ordersByCustomerId = new Map<string, Array<Order>>();

	async save({ order }: { readonly order: Order }): Promise<void> {
		const customerOrders = this.ordersByCustomerId.get(order.customerId) ?? [];

		this.ordersByCustomerId.set(order.customerId, [...customerOrders, order]);
	}

	async findByCustomerId({
		customerId,
	}: {
		readonly customerId: string;
	}): Promise<ReadonlyArray<Order>> {
		return (this.ordersByCustomerId.get(customerId) ?? []).toSorted(
			mostRecentFirst,
		);
	}
}
