import type { ResponseSchema } from "../../../../shared/presentation/openapi-schema";

export const listProductsResponseOpenApiSchema: ResponseSchema = {
	type: "object",
	required: ["products"],
	properties: {
		products: {
			type: "array",
			items: {
				type: "object",
				required: ["id", "sku", "name", "unitPriceCents", "currency"],
				properties: {
					id: {
						type: "string",
						format: "uuid",
						example: "11111111-1111-4111-8111-111111111111",
					},
					sku: { type: "string", example: "COFFEE-1KG" },
					name: { type: "string", example: "Arabica coffee beans 1kg" },
					unitPriceCents: { type: "integer", example: 1890 },
					currency: { type: "string", example: "EUR" },
				},
			},
		},
	},
};
