import { describe, expect, it } from "vitest";

import { createOrderRequestSchema } from "./create-order.request";

describe("createOrderRequestSchema", () => {
	it("normalizes product ids to lowercase", () => {
		const request = createOrderRequestSchema.parse({
			lines: [
				{ productId: "AAAAAAAA-1111-4111-8111-111111111111", quantity: 1 },
			],
		});

		expect(request.lines[0]?.productId).toBe(
			"aaaaaaaa-1111-4111-8111-111111111111",
		);
	});
});
