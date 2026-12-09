import type { ProductRepository } from "#src/modules/catalog/application/ports/product-repository.port";
import type { Product } from "#src/modules/catalog/domain/product";
import { catalogSeed } from "./catalog-seed";
import type { ProductRow } from "./product.table";
import { toProduct } from "./product-row";

const byName = (left: Product, right: Product): number =>
	left.name.localeCompare(right.name);

export class InMemoryProductRepository implements ProductRepository {
	private readonly activeProductsById: ReadonlyMap<string, Product>;

	constructor(rows: ReadonlyArray<ProductRow> = catalogSeed) {
		this.activeProductsById = new Map(
			rows.filter((row) => row.isActive).map((row) => [row.id, toProduct(row)]),
		);
	}

	async findAllActive(): Promise<ReadonlyArray<Product>> {
		return [...this.activeProductsById.values()].sort(byName);
	}

	// PostgreSQL compares UUIDs without case sensitivity.
	async findActiveByIds({
		productIds,
	}: {
		readonly productIds: ReadonlyArray<string>;
	}): Promise<ReadonlyArray<Product>> {
		const uniqueIds = new Set(
			productIds.map((productId) => productId.toLowerCase()),
		);

		return [...uniqueIds]
			.map((productId) => this.activeProductsById.get(productId))
			.filter((product) => product !== undefined);
	}
}
