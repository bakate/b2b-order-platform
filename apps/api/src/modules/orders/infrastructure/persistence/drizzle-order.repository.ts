import { asc, desc, eq, inArray } from "drizzle-orm";

import type { OrderRepository } from "#src/modules/orders/application/ports/order-repository.port";
import { Order, type OrderLine } from "#src/modules/orders/domain/order";
import type { Database } from "#src/shared/infrastructure/database/database.module";
import { type OrderLineRow, orderLinesTable, ordersTable } from "./order.table";

export class DrizzleOrderRepository implements OrderRepository {
	constructor(private readonly database: Database) {}

	async save({ order }: { readonly order: Order }): Promise<void> {
		await this.database.transaction(async (transaction) => {
			await transaction.insert(ordersTable).values({
				id: order.id,
				customerId: order.customerId,
				status: order.status,
				totalCents: order.totalCents,
				currency: order.currency,
				createdAt: order.createdAt,
			});
			await transaction
				.insert(orderLinesTable)
				.values(order.lines.map((line) => ({ ...line, orderId: order.id })));
		});
	}

	async findByCustomerId({
		customerId,
	}: {
		readonly customerId: string;
	}): Promise<ReadonlyArray<Order>> {
		const orderRows = await this.database
			.select()
			.from(ordersTable)
			.where(eq(ordersTable.customerId, customerId))
			.orderBy(desc(ordersTable.createdAt));

		if (orderRows.length === 0) {
			return [];
		}

		const lineRows = await this.database
			.select()
			.from(orderLinesTable)
			.where(
				inArray(
					orderLinesTable.orderId,
					orderRows.map((row) => row.id),
				),
			)
			.orderBy(asc(orderLinesTable.productName));
		const linesByOrderId = Map.groupBy(lineRows, (row) => row.orderId);

		return orderRows.map((row) =>
			Order.fromPersistence({
				...row,
				lines: (linesByOrderId.get(row.id) ?? []).map(toOrderLine),
			}),
		);
	}
}

const toOrderLine = ({ orderId: _orderId, ...line }: OrderLineRow): OrderLine =>
	line;
