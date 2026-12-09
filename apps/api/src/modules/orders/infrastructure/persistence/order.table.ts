import { sql } from "drizzle-orm";
import {
	check,
	index,
	integer,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";

import { customersTable } from "#src/modules/auth/infrastructure/persistence/customer.table";
import { productsTable } from "#src/modules/catalog/infrastructure/persistence/product.table";

export const ordersTable = pgTable(
	"orders",
	{
		id: uuid("id").primaryKey(),
		customerId: uuid("customer_id")
			.notNull()
			.references(() => customersTable.id, { onDelete: "restrict" }),
		status: text("status", { enum: ["submitted"] }).notNull(),
		totalCents: integer("total_cents").notNull(),
		currency: text("currency").notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
	},
	(table) => [
		check("orders_total_cents_check", sql`${table.totalCents} >= 0`),
		index("orders_customer_id_created_at_idx").on(
			table.customerId,
			table.createdAt.desc(),
		),
	],
);

export const orderLinesTable = pgTable(
	"order_lines",
	{
		id: uuid("id").primaryKey(),
		orderId: uuid("order_id")
			.notNull()
			.references(() => ordersTable.id, { onDelete: "cascade" }),
		productId: uuid("product_id")
			.notNull()
			.references(() => productsTable.id, { onDelete: "restrict" }),
		sku: text("sku").notNull(),
		productName: text("product_name").notNull(),
		quantity: integer("quantity").notNull(),
		unitPriceCents: integer("unit_price_cents").notNull(),
		lineTotalCents: integer("line_total_cents").notNull(),
	},
	(table) => [
		check("order_lines_quantity_check", sql`${table.quantity} > 0`),
		check(
			"order_lines_unit_price_cents_check",
			sql`${table.unitPriceCents} > 0`,
		),
		check(
			"order_lines_line_total_cents_check",
			sql`${table.lineTotalCents} > 0`,
		),
		index("order_lines_order_id_idx").on(table.orderId),
	],
);

export type OrderRow = typeof ordersTable.$inferSelect;
export type OrderLineRow = typeof orderLinesTable.$inferSelect;
