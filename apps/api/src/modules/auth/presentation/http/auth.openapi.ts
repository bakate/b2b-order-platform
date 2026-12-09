import { minimumPasswordLength } from "#src/modules/auth/domain/password-policy";
import type {
	RequestBodySchema,
	ResponseSchema,
} from "#src/shared/presentation/openapi-schema";

const customerSchema = {
	type: "object",
	required: ["id", "companyName", "email", "createdAt"],
	properties: {
		id: {
			type: "string",
			format: "uuid",
			example: "6f0dfd9f-6b6e-4918-9312-8c0f7f54631d",
		},
		companyName: { type: "string", example: "Acme" },
		email: { type: "string", format: "email", example: "buyer@acme.test" },
		createdAt: {
			type: "string",
			format: "date-time",
			example: "2026-07-09T15:02:14.025Z",
		},
	},
} satisfies ResponseSchema;

export const signUpBodyOpenApiSchema: RequestBodySchema = {
	type: "object",
	required: ["companyName", "email", "password"],
	properties: {
		companyName: { type: "string", minLength: 1, example: "Acme" },
		email: { type: "string", format: "email", example: "buyer@acme.test" },
		password: { type: "string", minLength: minimumPasswordLength },
	},
};

export const signInBodyOpenApiSchema: RequestBodySchema = {
	type: "object",
	required: ["email", "password"],
	properties: {
		email: { type: "string", format: "email", example: "buyer@acme.test" },
		password: { type: "string", minLength: 1 },
	},
};

export const authCustomerResponseOpenApiSchema: ResponseSchema = {
	type: "object",
	required: ["customer"],
	properties: { customer: customerSchema },
};

export const authSessionResponseOpenApiSchema: ResponseSchema = {
	type: "object",
	required: ["customer"],
	properties: { customer: { ...customerSchema, nullable: true } },
};

export const signOutResponseOpenApiSchema: ResponseSchema = {
	type: "object",
	required: ["success"],
	properties: { success: { type: "boolean", enum: [true] } },
};
