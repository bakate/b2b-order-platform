import { Inject, Injectable } from "@nestjs/common";
import type { Pool } from "pg";
import type { ProductRepository } from "#src/modules/catalog/application/ports/product-repository.port";
import { Product } from "#src/modules/catalog/domain/product";
import { DATABASE_POOL } from "#src/shared/infrastructure/database/database-pool.provider";

type ProductRow = {
	readonly id: string;
	readonly sku: string;
	readonly name: string;
	readonly unit_price_cents: number;
	readonly currency: string;
};

@Injectable()
export class PostgresProductRepository implements ProductRepository {
	constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

	async findAllActive(): Promise<ReadonlyArray<Product>> {
		const result = await this.pool.query<ProductRow>(
			`
				select id, sku, name, unit_price_cents, currency
				from products
				where is_active = true
				order by name asc
			`,
		);

		return result.rows.map(toProduct);
	}

	async findActiveByIds({
		productIds,
	}: {
		readonly productIds: ReadonlyArray<string>;
	}): Promise<ReadonlyArray<Product>> {
		const result = await this.pool.query<ProductRow>(
			`
				select id, sku, name, unit_price_cents, currency
				from products
				where id = any($1::uuid[]) and is_active = true
			`,
			[productIds],
		);

		return result.rows.map(toProduct);
	}
}

const toProduct = (row: ProductRow): Product =>
	Product.fromPersistence({
		id: row.id,
		sku: row.sku,
		name: row.name,
		unitPriceCents: row.unit_price_cents,
		currency: row.currency,
	});
