import { HttpException, type HttpStatus } from "@nestjs/common";

import type { ResponseSchema } from "./openapi-schema";

export const PROBLEM_JSON_MEDIA_TYPE = "application/problem+json";

export const fieldErrorCodes = [
	"required",
	"invalid_type",
	"too_short",
	"too_long",
	"too_small",
	"too_large",
	"invalid_format",
	"invalid_value",
	"unrecognized_key",
	"invalid",
] as const;

export type FieldErrorCode = (typeof fieldErrorCodes)[number];

export const fieldLocations = ["body", "query", "path"] as const;

export type FieldError = {
	readonly in: (typeof fieldLocations)[number];
	readonly pointer: string;
	readonly code: FieldErrorCode;
	readonly params?: Readonly<Record<string, string | number>>;
};

export type ProblemDetails = {
	readonly type: string;
	readonly title: string;
	readonly status: number;
	readonly detail: string;
	readonly errors?: readonly FieldError[];
};

export type ProblemKind = Pick<ProblemDetails, "type" | "title">;

// RFC 9457: clients match on `type`, so a published type never changes.
export const requestProblems = {
	invalid: { type: "request/invalid", title: "The request is invalid." },
	notFound: {
		type: "request/not-found",
		title: "The resource does not exist.",
	},
	rateLimited: { type: "request/rate-limited", title: "Too many requests." },
	failed: { type: "request/failed", title: "The request failed." },
} as const satisfies Record<string, ProblemKind>;

export const serverProblems = {
	internal: { type: "server/internal", title: "Internal server error." },
	unavailable: {
		type: "server/unavailable",
		title: "A dependency of the API is unavailable.",
	},
} as const satisfies Record<string, ProblemKind>;

export class ProblemDetailsException extends HttpException {
	readonly problem: ProblemDetails;

	constructor(problem: ProblemDetails) {
		super(problem, problem.status);
		this.problem = problem;
	}
}

export function problemDetailsOpenApiSchema({
	types,
	status,
}: {
	readonly types: readonly string[];
	readonly status: HttpStatus;
}): ResponseSchema {
	return {
		type: "object",
		required: ["type", "title", "status", "detail"],
		properties: {
			type: {
				type: "string",
				enum: [...types],
				description: "Stable code of the problem, to match on.",
			},
			title: { type: "string", description: "English summary of the type." },
			status: { type: "integer", enum: [status] },
			detail: {
				type: "string",
				description: "English explanation of this occurrence, for debugging.",
			},
		},
	};
}

export const validationProblemOpenApiSchema: ResponseSchema = {
	type: "object",
	required: ["type", "title", "status", "detail", "errors"],
	properties: {
		...problemDetailsOpenApiSchema({
			types: [requestProblems.invalid.type],
			status: 400,
		}).properties,
		errors: {
			type: "array",
			description:
				"One entry per invalid field, for the client to map to a message.",
			items: {
				type: "object",
				required: ["in", "pointer", "code"],
				properties: {
					in: { type: "string", enum: [...fieldLocations] },
					pointer: {
						type: "string",
						description: "RFC 6901 JSON pointer to the field, such as /title.",
						example: "/title",
					},
					code: { type: "string", enum: [...fieldErrorCodes] },
					params: {
						type: "object",
						description: "Values the message needs, such as maximum.",
						additionalProperties: {
							oneOf: [{ type: "string" }, { type: "number" }],
						},
					},
				},
			},
		},
	},
};
