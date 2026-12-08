import type { Product } from "../../domain/product";

export type ProductRepository = {
	findAllActive(): Promise<ReadonlyArray<Product>>;
	findActiveByIds(params: {
		readonly productIds: ReadonlyArray<string>;
	}): Promise<ReadonlyArray<Product>>;
};
