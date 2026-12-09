import { sql } from "drizzle-orm";
import {
	boolean,
	check,
	integer,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";

export const productsTable = pgTable(
	"products",
	{
		id: uuid("id").primaryKey(),
		sku: text("sku").notNull().unique(),
		name: text("name").notNull(),
		unitPriceCents: integer("unit_price_cents").notNull(),
		currency: text("currency").notNull(),
		isActive: boolean("is_active").notNull(),
		createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
	},
	(table) => [
		check("products_unit_price_cents_check", sql`${table.unitPriceCents} > 0`),
	],
);

export type ProductRow = typeof productsTable.$inferSelect;
