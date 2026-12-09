import { and, asc, eq, inArray } from "drizzle-orm";
import type { ProductRepository } from "#src/modules/catalog/application/ports/product-repository.port";
import type { Product } from "#src/modules/catalog/domain/product";
import type { Database } from "#src/shared/infrastructure/database/database.module";
import { productsTable } from "./product.table";
import { toProduct } from "./product-row";

export class DrizzleProductRepository implements ProductRepository {
	constructor(private readonly database: Database) {}

	async findAllActive(): Promise<ReadonlyArray<Product>> {
		const rows = await this.database
			.select()
			.from(productsTable)
			.where(eq(productsTable.isActive, true))
			.orderBy(asc(productsTable.name));

		return rows.map(toProduct);
	}

	async findActiveByIds({
		productIds,
	}: {
		readonly productIds: ReadonlyArray<string>;
	}): Promise<ReadonlyArray<Product>> {
		if (productIds.length === 0) {
			return [];
		}

		const rows = await this.database
			.select()
			.from(productsTable)
			.where(
				and(
					inArray(productsTable.id, [...productIds]),
					eq(productsTable.isActive, true),
				),
			);

		return rows.map(toProduct);
	}
}
