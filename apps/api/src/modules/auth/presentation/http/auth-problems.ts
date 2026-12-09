import { HttpStatus } from "@nestjs/common";

import type { SignInError } from "#src/modules/auth/application/use-cases/sign-in.use-case";
import type { SignUpError } from "#src/modules/auth/application/use-cases/sign-up.use-case";
import type { ProblemKind } from "#src/shared/presentation/problem-details";

type AuthProblem = ProblemKind & { readonly status: HttpStatus };

// RFC 9457: clients match on `type`, so a published type never changes.
export const authProblems = {
	invalidCompanyName: {
		type: "auth/invalid-company-name",
		title: "The company name is invalid.",
		status: HttpStatus.BAD_REQUEST,
	},
	invalidEmail: {
		type: "auth/invalid-email",
		title: "The email is invalid.",
		status: HttpStatus.BAD_REQUEST,
	},
	invalidPassword: {
		type: "auth/invalid-password",
		title: "The password does not meet the policy.",
		status: HttpStatus.BAD_REQUEST,
	},
	customerAlreadyExists: {
		type: "auth/customer-already-exists",
		title: "A customer already uses this email.",
		status: HttpStatus.CONFLICT,
	},
	invalidCredentials: {
		type: "auth/invalid-credentials",
		title: "The email or password is invalid.",
		status: HttpStatus.UNAUTHORIZED,
	},
	unauthenticated: {
		type: "auth/unauthenticated",
		title: "Authentication is required.",
		status: HttpStatus.UNAUTHORIZED,
	},
} as const satisfies Record<string, AuthProblem>;

export const authProblemBySignUpError = {
	INVALID_COMPANY_NAME: authProblems.invalidCompanyName,
	INVALID_EMAIL: authProblems.invalidEmail,
	INVALID_PASSWORD: authProblems.invalidPassword,
	CUSTOMER_ALREADY_EXISTS: authProblems.customerAlreadyExists,
} as const satisfies Record<SignUpError["code"], AuthProblem>;

export const authProblemBySignInError = {
	INVALID_CREDENTIALS: authProblems.invalidCredentials,
} as const satisfies Record<SignInError["code"], AuthProblem>;
