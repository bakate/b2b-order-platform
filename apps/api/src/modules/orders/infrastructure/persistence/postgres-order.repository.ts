import { Inject, Injectable } from "@nestjs/common";
import type { Pool } from "pg";
import type { OrderRepository } from "#src/modules/orders/application/ports/order-repository.port";
import {
	Order,
	type OrderLine,
	type OrderStatus,
} from "#src/modules/orders/domain/order";
import { DATABASE_POOL } from "#src/shared/infrastructure/database/database-pool.provider";

type OrderRow = {
	readonly id: string;
	readonly customer_id: string;
	readonly status: OrderStatus;
	readonly total_cents: number;
	readonly currency: string;
	readonly created_at: Date;
};

type OrderLineRow = {
	readonly id: string;
	readonly order_id: string;
	readonly product_id: string;
	readonly sku: string;
	readonly product_name: string;
	readonly quantity: number;
	readonly unit_price_cents: number;
	readonly line_total_cents: number;
};

@Injectable()
export class PostgresOrderRepository implements OrderRepository {
	constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

	// A single statement keeps the order and its lines atomic.
	async save({ order }: { readonly order: Order }): Promise<void> {
		await this.pool.query(
			`
				with new_order as (
					insert into orders (id, customer_id, status, total_cents, currency, created_at)
					values ($1, $2, $3, $4, $5, $6)
					returning id
				)
				insert into order_lines (
					id,
					order_id,
					product_id,
					sku,
					product_name,
					quantity,
					unit_price_cents,
					line_total_cents
				)
				select
					line.id,
					new_order.id,
					line."productId",
					line.sku,
					line."productName",
					line.quantity,
					line."unitPriceCents",
					line."lineTotalCents"
				from new_order
				cross join jsonb_to_recordset($7::jsonb) as line(
					id uuid,
					"productId" uuid,
					sku text,
					"productName" text,
					quantity integer,
					"unitPriceCents" integer,
					"lineTotalCents" integer
				)
			`,
			[
				order.id,
				order.customerId,
				order.status,
				order.totalCents,
				order.currency,
				order.createdAt,
				JSON.stringify(order.lines),
			],
		);
	}

	async findByCustomerId({
		customerId,
	}: {
		readonly customerId: string;
	}): Promise<ReadonlyArray<Order>> {
		const orderResult = await this.pool.query<OrderRow>(
			`
				select id, customer_id, status, total_cents, currency, created_at
				from orders
				where customer_id = $1
				order by created_at desc
			`,
			[customerId],
		);
		const orderIds = orderResult.rows.map((row) => row.id);

		if (orderIds.length === 0) {
			return [];
		}

		const lineResult = await this.pool.query<OrderLineRow>(
			`
				select
					id,
					order_id,
					product_id,
					sku,
					product_name,
					quantity,
					unit_price_cents,
					line_total_cents
				from order_lines
				where order_id = any($1::uuid[])
				order by product_name asc
			`,
			[orderIds],
		);

		const linesByOrderId = Map.groupBy(lineResult.rows, (row) => row.order_id);

		return orderResult.rows.map((row) =>
			Order.fromPersistence({
				id: row.id,
				customerId: row.customer_id,
				status: row.status,
				totalCents: row.total_cents,
				currency: row.currency,
				lines: (linesByOrderId.get(row.id) ?? []).map(toOrderLine),
				createdAt: row.created_at,
			}),
		);
	}
}

const toOrderLine = (row: OrderLineRow): OrderLine => ({
	id: row.id,
	productId: row.product_id,
	sku: row.sku,
	productName: row.product_name,
	quantity: row.quantity,
	unitPriceCents: row.unit_price_cents,
	lineTotalCents: row.line_total_cents,
});
