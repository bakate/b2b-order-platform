import type { ArgumentsHost } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { HttpExceptionFilter } from "./http-exception.filter";
import type { ProblemDetails } from "./problem-details";
import { ZodValidationPipe } from "./zod-validation.pipe";

const orderBodySchema = z.object({
	lines: z
		.array(z.object({ productId: z.uuid(), quantity: z.number().int() }))
		.min(1),
});

describe("problem details", () => {
	it("Given an invalid body, when it is validated, then each invalid field is reported with a JSON pointer", () => {
		const response = respondTo(() =>
			new ZodValidationPipe(orderBodySchema).transform(
				{ lines: [{ productId: "not-a-uuid" }] },
				{ type: "body" },
			),
		);

		expect(response).toEqual({
			status: 400,
			mediaType: "application/problem+json",
			body: expect.objectContaining({
				type: "request/invalid",
				status: 400,
				errors: [
					{
						in: "body",
						pointer: "/lines/0/productId",
						code: "invalid_format",
						params: { format: "uuid" },
					},
					{ in: "body", pointer: "/lines/0/quantity", code: "required" },
				],
			}),
		});
	});

	it("Given an unexpected error, when it reaches the filter, then the response hides its message", () => {
		const response = respondTo(() => {
			throw new Error("password=secret leaked from a driver");
		});

		expect(response.status).toBe(500);
		expect(response.body).toEqual({
			type: "server/internal",
			title: "Internal server error.",
			status: 500,
			detail: "An unexpected error occurred.",
		});
	});
});

type CapturedResponse = {
	status?: number;
	mediaType?: string;
	body?: ProblemDetails;
};

const respondTo = (action: () => unknown): CapturedResponse => {
	const captured: CapturedResponse = {};
	const response = {
		status: (status: number) => {
			captured.status = status;
			return response;
		},
		type: (mediaType: string) => {
			captured.mediaType = mediaType;
			return response;
		},
		json: (body: ProblemDetails) => {
			captured.body = body;
		},
	};
	const host = {
		switchToHttp: () => ({ getResponse: () => response }),
	} as unknown as ArgumentsHost;

	try {
		action();
	} catch (exception) {
		new HttpExceptionFilter().catch(exception, host);
	}

	return captured;
};
