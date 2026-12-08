import { z } from "zod";

export const createOrderRequestSchema = z.object({
	lines: z
		.array(
			z.object({
				// PostgreSQL returns lowercase UUIDs.
				productId: z.uuid().toLowerCase(),
				quantity: z.number().int().positive(),
			}),
		)
		.min(1),
});

export type CreateOrderRequest = z.infer<typeof createOrderRequestSchema>;
