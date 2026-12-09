import type { ProductRow } from "./product.table";

const seededAt = new Date("2026-01-01T00:00:00.000Z");

// The demo has no back office: these products are the whole catalog, in PostgreSQL and in memory.
export const catalogSeed: ReadonlyArray<ProductRow> = [
	{
		id: "11111111-1111-4111-8111-111111111111",
		sku: "COFFEE-1KG",
		name: "Arabica coffee beans 1kg",
		unitPriceCents: 1890,
		currency: "EUR",
		isActive: true,
		createdAt: seededAt,
	},
	{
		id: "22222222-2222-4222-8222-222222222222",
		sku: "TEA-200G",
		name: "Green tea 200g",
		unitPriceCents: 950,
		currency: "EUR",
		isActive: true,
		createdAt: seededAt,
	},
	{
		id: "33333333-3333-4333-8333-333333333333",
		sku: "CUPS-100",
		name: "Compostable cups pack 100",
		unitPriceCents: 720,
		currency: "EUR",
		isActive: true,
		createdAt: seededAt,
	},
];
