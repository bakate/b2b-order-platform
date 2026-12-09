import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { customersTable } from "./customer.table";

export const authSessionsTable = pgTable("auth_sessions", {
	id: uuid("id").primaryKey(),
	customerId: uuid("customer_id")
		.notNull()
		.references(() => customersTable.id, { onDelete: "cascade" }),
	tokenHash: text("token_hash").notNull().unique(),
	expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
	createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});

export type SessionRow = typeof authSessionsTable.$inferSelect;
