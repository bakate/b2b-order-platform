import { Module } from "@nestjs/common";

import {
	DATABASE,
	type Database,
} from "#src/shared/infrastructure/database/database.module";
import {
	PRODUCT_REPOSITORY,
	type ProductRepository,
} from "./application/ports/product-repository.port";
import { ListProductsUseCase } from "./application/use-cases/list-products.use-case";
import { DrizzleProductRepository } from "./infrastructure/persistence/drizzle-product.repository";
import { InMemoryProductRepository } from "./infrastructure/persistence/in-memory-product.repository";
import { CatalogController } from "./presentation/http/catalog.controller";

@Module({
	controllers: [CatalogController],
	providers: [
		{
			provide: PRODUCT_REPOSITORY,
			inject: [DATABASE],
			useFactory: (database: Database | null): ProductRepository =>
				database === null
					? new InMemoryProductRepository()
					: new DrizzleProductRepository(database),
		},
		{
			provide: ListProductsUseCase,
			inject: [PRODUCT_REPOSITORY],
			useFactory: (productRepository: ProductRepository) =>
				new ListProductsUseCase({ productRepository }),
		},
	],
	exports: [PRODUCT_REPOSITORY],
})
export class CatalogModule {}
