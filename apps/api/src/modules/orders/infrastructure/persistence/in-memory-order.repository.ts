import type { OrderRepository } from "#src/modules/orders/application/ports/order-repository.port";
import { Order, type OrderLine } from "#src/modules/orders/domain/order";

const mostRecentFirst = (left: Order, right: Order): number =>
	right.createdAt.getTime() - left.createdAt.getTime();

const byProductName = (left: OrderLine, right: OrderLine): number =>
	left.productName.localeCompare(right.productName);

export class InMemoryOrderRepository implements OrderRepository {
	private readonly ordersByCustomerId = new Map<string, Array<Order>>();

	async save({ order }: { readonly order: Order }): Promise<void> {
		const customerOrders = this.ordersByCustomerId.get(order.customerId) ?? [];

		this.ordersByCustomerId.set(order.customerId, [...customerOrders, order]);
	}

	// Returns orders and lines in the order the Drizzle adapter reads them.
	async findByCustomerId({
		customerId,
	}: {
		readonly customerId: string;
	}): Promise<ReadonlyArray<Order>> {
		return (this.ordersByCustomerId.get(customerId) ?? [])
			.toSorted(mostRecentFirst)
			.map((order) =>
				Order.fromPersistence({
					id: order.id,
					customerId: order.customerId,
					status: order.status,
					totalCents: order.totalCents,
					currency: order.currency,
					createdAt: order.createdAt,
					lines: order.lines.toSorted(byProductName),
				}),
			);
	}
}
