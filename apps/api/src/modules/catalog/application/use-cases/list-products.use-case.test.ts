import { describe, expect, it } from "vitest";

import { Product } from "../../domain/product";
import type { ProductRepository } from "../ports/product-repository.port";
import { ListProductsUseCase } from "./list-products.use-case";

describe("ListProductsUseCase", () => {
	it("returns the active products of the catalog", async () => {
		const coffee = Product.fromPersistence({
			id: "11111111-1111-4111-8111-111111111111",
			sku: "COFFEE-1KG",
			name: "Arabica coffee beans 1kg",
			unitPriceCents: 1890,
			currency: "EUR",
		});
		const productRepository: ProductRepository = {
			async findAllActive() {
				return [coffee];
			},
			async findActiveByIds() {
				return [];
			},
		};
		const useCase = new ListProductsUseCase(productRepository);

		const products = await useCase.execute();

		expect(products).toEqual([coffee]);
	});
});
