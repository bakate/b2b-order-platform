import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const customersTable = pgTable("customers", {
	id: uuid("id").primaryKey(),
	companyName: text("company_name").notNull(),
	email: text("email").notNull().unique(),
	passwordHash: text("password_hash").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});

export type CustomerRow = typeof customersTable.$inferSelect;
