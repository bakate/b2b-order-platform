import type { Product } from "#src/modules/catalog/domain/product";

export type ProductResponseDto = {
	readonly id: string;
	readonly sku: string;
	readonly name: string;
	readonly unitPriceCents: number;
	readonly currency: string;
};

export type ListProductsResponseDto = {
	readonly products: ReadonlyArray<ProductResponseDto>;
};

export const toProductResponseDto = ({
	product,
}: {
	readonly product: Product;
}): ProductResponseDto => ({
	id: product.id,
	sku: product.sku,
	name: product.name,
	unitPriceCents: product.unitPriceCents,
	currency: product.currency,
});
