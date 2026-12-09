import type { Product } from "#src/modules/catalog/domain/product";

export type ProductRepository = {
	findAllActive(): Promise<ReadonlyArray<Product>>;
	findActiveByIds(params: {
		readonly productIds: ReadonlyArray<string>;
	}): Promise<ReadonlyArray<Product>>;
};

export const PRODUCT_REPOSITORY = Symbol("PRODUCT_REPOSITORY");
