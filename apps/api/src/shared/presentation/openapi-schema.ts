import type { ApiBody, ApiOkResponse } from "@nestjs/swagger";

export type RequestBodySchema = Extract<
	Parameters<typeof ApiBody>[0],
	{ readonly schema: unknown }
>["schema"];
export type ResponseSchema = Extract<
	NonNullable<Parameters<typeof ApiOkResponse>[0]>,
	{ readonly schema: unknown }
>["schema"];
