import type {
	RequestBodySchema,
	ResponseSchema,
} from "../../../../shared/presentation/openapi-schema";

const uuidSchema = {
	type: "string",
	format: "uuid",
	example: "11111111-1111-4111-8111-111111111111",
} satisfies ResponseSchema;

const orderSchema: ResponseSchema = {
	type: "object",
	required: [
		"id",
		"customerId",
		"status",
		"totalCents",
		"currency",
		"lines",
		"createdAt",
	],
	properties: {
		id: uuidSchema,
		customerId: uuidSchema,
		status: { type: "string", enum: ["submitted"] },
		totalCents: { type: "integer", example: 3780 },
		currency: { type: "string", example: "EUR" },
		lines: {
			type: "array",
			items: {
				type: "object",
				required: [
					"id",
					"productId",
					"sku",
					"productName",
					"quantity",
					"unitPriceCents",
					"lineTotalCents",
				],
				properties: {
					id: uuidSchema,
					productId: uuidSchema,
					sku: { type: "string", example: "COFFEE-1KG" },
					productName: { type: "string", example: "Arabica coffee beans 1kg" },
					quantity: { type: "integer", example: 2 },
					unitPriceCents: { type: "integer", example: 1890 },
					lineTotalCents: { type: "integer", example: 3780 },
				},
			},
		},
		createdAt: {
			type: "string",
			format: "date-time",
			example: "2026-07-09T15:02:14.025Z",
		},
	},
};

export const createOrderBodyOpenApiSchema: RequestBodySchema = {
	type: "object",
	required: ["lines"],
	properties: {
		lines: {
			type: "array",
			minItems: 1,
			items: {
				type: "object",
				required: ["productId", "quantity"],
				properties: {
					productId: uuidSchema,
					quantity: { type: "integer", minimum: 1, example: 2 },
				},
			},
		},
	},
};

export const createOrderResponseOpenApiSchema: ResponseSchema = {
	type: "object",
	required: ["order"],
	properties: { order: orderSchema },
};

export const listOrdersResponseOpenApiSchema: ResponseSchema = {
	type: "object",
	required: ["orders"],
	properties: { orders: { type: "array", items: orderSchema } },
};
