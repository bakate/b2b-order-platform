import {
	type ArgumentMetadata,
	HttpStatus,
	type Paramtype,
	type PipeTransform,
} from "@nestjs/common";
import type { z } from "zod";

import {
	type FieldError,
	ProblemDetailsException,
	requestProblems,
} from "./problem-details";

type ZodIssue = z.core.$ZodIssue;

const fieldLocationByParamtype = {
	body: "body",
	query: "query",
	param: "path",
	custom: "body",
} as const satisfies Record<Paramtype, FieldError["in"]>;

const sizeCodesByOrigin = {
	string: { tooSmall: "too_short", tooBig: "too_long" },
	number: { tooSmall: "too_small", tooBig: "too_large" },
} as const satisfies Record<
	string,
	{ readonly tooSmall: FieldError["code"]; readonly tooBig: FieldError["code"] }
>;

export class ZodValidationPipe<TOutput>
	implements PipeTransform<unknown, TOutput>
{
	constructor(private readonly schema: z.ZodType<TOutput>) {}

	transform(value: unknown, metadata: ArgumentMetadata): TOutput {
		// The input is reported to classify missing fields only; it never reaches the response.
		const result = this.schema.safeParse(value, { reportInput: true });

		if (result.success) {
			return result.data;
		}

		const location = fieldLocationByParamtype[metadata.type];
		const parentPath = metadata.data === undefined ? [] : [metadata.data];

		throw new ProblemDetailsException({
			...requestProblems.invalid,
			status: HttpStatus.BAD_REQUEST,
			detail: "One or more fields are invalid.",
			errors: result.error.issues.flatMap((issue) =>
				toFieldErrors({ issue, location, parentPath }),
			),
		});
	}
}

function toFieldErrors({
	issue,
	location,
	parentPath,
}: {
	readonly issue: ZodIssue;
	readonly location: FieldError["in"];
	readonly parentPath: readonly PropertyKey[];
}): readonly FieldError[] {
	const path = [...parentPath, ...issue.path];
	const fieldError = (
		code: FieldError["code"],
		params?: FieldError["params"],
	): FieldError => ({
		in: location,
		pointer: toJsonPointer(path),
		code,
		...(params === undefined ? {} : { params }),
	});

	switch (issue.code) {
		case "invalid_type":
			return [
				issue.input === undefined
					? fieldError("required")
					: fieldError("invalid_type", { expected: issue.expected }),
			];
		case "too_small":
			return [
				fieldError(sizeCodesFor(issue.origin).tooSmall, {
					minimum: Number(issue.minimum),
				}),
			];
		case "too_big":
			return [
				fieldError(sizeCodesFor(issue.origin).tooBig, {
					maximum: Number(issue.maximum),
				}),
			];
		case "invalid_format":
			return [fieldError("invalid_format", { format: issue.format })];
		case "invalid_value":
			return [fieldError("invalid_value")];
		case "unrecognized_keys":
			return issue.keys.map((key) => ({
				in: location,
				pointer: toJsonPointer([...path, key]),
				code: "unrecognized_key",
			}));
		default:
			return [fieldError("invalid")];
	}
}

function sizeCodesFor(origin: string) {
	return origin === "string"
		? sizeCodesByOrigin.string
		: sizeCodesByOrigin.number;
}

// RFC 6901: "~" and "/" inside a segment are escaped as "~0" and "~1".
function toJsonPointer(path: readonly PropertyKey[]): string {
	return path
		.map(
			(segment) =>
				`/${String(segment).replaceAll("~", "~0").replaceAll("/", "~1")}`,
		)
		.join("");
}
