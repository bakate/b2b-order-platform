import { Controller, Get, Inject } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";

import { ListProductsUseCase } from "#src/modules/catalog/application/use-cases/list-products.use-case";
import { listProductsResponseOpenApiSchema } from "./catalog.openapi";
import {
	type ListProductsResponseDto,
	toProductResponseDto,
} from "./product-response.dto";

@ApiTags("Products")
@Controller("products")
export class CatalogController {
	constructor(
		@Inject(ListProductsUseCase)
		private readonly listProductsUseCase: ListProductsUseCase,
	) {}

	@Get()
	@ApiOperation({ summary: "List active products" })
	@ApiOkResponse({
		description: "Products returned.",
		schema: listProductsResponseOpenApiSchema,
	})
	async list(): Promise<ListProductsResponseDto> {
		const products = await this.listProductsUseCase.execute();

		return {
			products: products.map((product) => toProductResponseDto({ product })),
		};
	}
}
