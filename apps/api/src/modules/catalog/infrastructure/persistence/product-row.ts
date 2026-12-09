import { Product } from "#src/modules/catalog/domain/product";
import type { ProductRow } from "./product.table";

export const toProduct = (row: ProductRow): Product =>
	Product.fromPersistence({
		id: row.id,
		sku: row.sku,
		name: row.name,
		unitPriceCents: row.unitPriceCents,
		currency: row.currency,
	});
