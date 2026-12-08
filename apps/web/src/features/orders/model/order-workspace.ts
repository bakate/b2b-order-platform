import { z } from "zod";

export const customerSchema = z.object({
	id: z.uuid(),
	companyName: z.string().min(1),
	email: z.email(),
	createdAt: z.coerce.date(),
});

export type Customer = z.infer<typeof customerSchema>;

export const productSchema = z.object({
	id: z.uuid(),
	sku: z.string().min(1),
	name: z.string().min(1),
	unitPriceCents: z.number().int().positive(),
	currency: z.string().min(1),
});

export type Product = z.infer<typeof productSchema>;

export const orderLineSchema = z.object({
	id: z.uuid(),
	productId: z.uuid(),
	sku: z.string().min(1),
	productName: z.string().min(1),
	quantity: z.number().int().positive(),
	unitPriceCents: z.number().int().positive(),
	lineTotalCents: z.number().int().positive(),
});

export type OrderLine = z.infer<typeof orderLineSchema>;

export const orderSchema = z.object({
	id: z.uuid(),
	customerId: z.uuid(),
	status: z.literal("submitted"),
	totalCents: z.number().int().nonnegative(),
	currency: z.string().min(1),
	lines: z.array(orderLineSchema),
	createdAt: z.coerce.date(),
});

export type Order = z.infer<typeof orderSchema>;

export const authCustomerResponseSchema = z.object({
	customer: customerSchema,
});

export const authSessionResponseSchema = z.object({
	customer: customerSchema.nullable(),
});

export const listProductsResponseSchema = z.object({
	products: z.array(productSchema),
});

export const createOrderResponseSchema = z.object({
	order: orderSchema,
});

export const listOrdersResponseSchema = z.object({
	orders: z.array(orderSchema),
});
