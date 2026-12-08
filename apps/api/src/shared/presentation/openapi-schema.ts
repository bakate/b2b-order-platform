import type { ApiBody, ApiOkResponse } from "@nestjs/swagger";

export type RequestBodySchema = Extract<
	Parameters<typeof ApiBody>[0],
	{ readonly schema: unknown }
>["schema"];
export type ResponseSchema = Extract<
	NonNullable<Parameters<typeof ApiOkResponse>[0]>,
	{ readonly schema: unknown }
>["schema"];

export const apiErrorOpenApiSchema: ResponseSchema = {
	type: "object",
	required: ["error"],
	properties: {
		error: {
			type: "object",
			required: ["code", "message"],
			properties: {
				code: {
					type: "string",
					example: "VALIDATION_FAILED",
				},
				message: {
					type: "string",
					example: "Request validation failed.",
				},
				details: {
					type: "array",
					items: {
						type: "object",
						required: ["message"],
						properties: {
							path: {
								type: "array",
								items: {
									type: "string",
								},
							},
							message: {
								type: "string",
								example: "Too small: expected string to have >=1 characters",
							},
						},
					},
				},
			},
		},
	},
};
