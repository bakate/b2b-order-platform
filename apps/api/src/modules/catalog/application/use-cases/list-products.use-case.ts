import type { ProductRepository } from "#src/modules/catalog/application/ports/product-repository.port";
import type { Product } from "#src/modules/catalog/domain/product";

export class ListProductsUseCase {
	constructor(
		private readonly dependencies: {
			readonly productRepository: ProductRepository;
		},
	) {}

	async execute(): Promise<ReadonlyArray<Product>> {
		return this.dependencies.productRepository.findAllActive();
	}
}
