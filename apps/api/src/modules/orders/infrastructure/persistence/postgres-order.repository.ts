import { Inject, Injectable } from "@nestjs/common";
import type { Pool } from "pg";

import { DATABASE_POOL } from "../../../../shared/infrastructure/database/database-pool.provider";
import type { OrderRepository } from "../../application/ports/order-repository.port";
import { Order, type OrderLine, type OrderStatus } from "../../domain/order";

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

	async save({ order }: { readonly order: Order }): Promise<void> {
		const client = await this.pool.connect();

		try {
			await client.query("begin");
			await client.query(
				`
					insert into orders (id, customer_id, status, total_cents, currency, created_at)
					values ($1, $2, $3, $4, $5, $6)
				`,
				[
					order.id,
					order.customerId,
					order.status,
					order.totalCents,
					order.currency,
					order.createdAt,
				],
			);

			for (const line of order.lines) {
				await client.query(
					`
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
						values ($1, $2, $3, $4, $5, $6, $7, $8)
					`,
					[
						line.id,
						order.id,
						line.productId,
						line.sku,
						line.productName,
						line.quantity,
						line.unitPriceCents,
						line.lineTotalCents,
					],
				);
			}

			await client.query("commit");
		} catch (error) {
			await client.query("rollback");
			throw error;
		} finally {
			client.release();
		}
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

		return orderResult.rows.map((row) =>
			Order.fromPersistence({
				id: row.id,
				customerId: row.customer_id,
				status: row.status,
				totalCents: row.total_cents,
				currency: row.currency,
				lines: this.toOrderLines({
					orderId: row.id,
					rows: lineResult.rows,
				}),
				createdAt: row.created_at,
			}),
		);
	}

	private toOrderLines({
		orderId,
		rows,
	}: {
		readonly orderId: string;
		readonly rows: ReadonlyArray<OrderLineRow>;
	}): ReadonlyArray<OrderLine> {
		return rows
			.filter((row) => row.order_id === orderId)
			.map((row) => ({
				id: row.id,
				productId: row.product_id,
				sku: row.sku,
				productName: row.product_name,
				quantity: row.quantity,
				unitPriceCents: row.unit_price_cents,
				lineTotalCents: row.line_total_cents,
			}));
	}
}
