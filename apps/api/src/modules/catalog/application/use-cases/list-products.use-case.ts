import type { Product } from "../../domain/product";
import type { ProductRepository } from "../ports/product-repository.port";

export class ListProductsUseCase {
	constructor(private readonly productRepository: ProductRepository) {}

	async execute(): Promise<ReadonlyArray<Product>> {
		return this.productRepository.findAllActive();
	}
}
