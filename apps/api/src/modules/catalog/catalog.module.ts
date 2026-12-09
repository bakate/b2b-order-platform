import { Module } from "@nestjs/common";

import { DatabaseModule } from "#src/shared/infrastructure/database/database.module";
import type { ProductRepository } from "./application/ports/product-repository.port";
import { ListProductsUseCase } from "./application/use-cases/list-products.use-case";
import { PostgresProductRepository } from "./infrastructure/persistence/postgres-product.repository";
import { CatalogController } from "./presentation/http/catalog.controller";

export const PRODUCT_REPOSITORY = Symbol("PRODUCT_REPOSITORY");

@Module({
	imports: [DatabaseModule],
	controllers: [CatalogController],
	providers: [
		{
			provide: PRODUCT_REPOSITORY,
			useClass: PostgresProductRepository,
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
