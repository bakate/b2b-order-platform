// drizzle-kit generates migrations from this file only (drizzle.config.ts): export every table here.

export { customersTable } from "#src/modules/auth/infrastructure/persistence/customer.table";
export { authSessionsTable } from "#src/modules/auth/infrastructure/persistence/session.table";
export { productsTable } from "#src/modules/catalog/infrastructure/persistence/product.table";
export {
	orderLinesTable,
	ordersTable,
} from "#src/modules/orders/infrastructure/persistence/order.table";
