import {
	Body,
	Controller,
	Get,
	Headers,
	HttpCode,
	HttpStatus,
	Inject,
	Post,
	Res,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
	ApiBadRequestResponse,
	ApiBody,
	ApiConflictResponse,
	ApiCreatedResponse,
	ApiOkResponse,
	ApiOperation,
	ApiTags,
	ApiUnauthorizedResponse,
} from "@nestjs/swagger";
import type { AppConfigService } from "#src/config/app.config";
import { SignInUseCase } from "#src/modules/auth/application/use-cases/sign-in.use-case";
import { SignOutUseCase } from "#src/modules/auth/application/use-cases/sign-out.use-case";
import { SignUpUseCase } from "#src/modules/auth/application/use-cases/sign-up.use-case";
import {
	PROBLEM_JSON_MEDIA_TYPE,
	ProblemDetailsException,
	problemDetailsOpenApiSchema,
	validationProblemOpenApiSchema,
} from "#src/shared/presentation/problem-details";
import { ZodValidationPipe } from "#src/shared/presentation/zod-validation.pipe";
import {
	authCustomerResponseOpenApiSchema,
	authSessionResponseOpenApiSchema,
	signInBodyOpenApiSchema,
	signOutResponseOpenApiSchema,
	signUpBodyOpenApiSchema,
} from "./auth.openapi";
import {
	type SignInRequest,
	type SignUpRequest,
	signInRequestSchema,
	signUpRequestSchema,
} from "./auth.requests";
import {
	authProblemBySignInError,
	authProblemBySignUpError,
	authProblems,
} from "./auth-problems";
import { AUTH_CONTROLLER_PATH, authRoutes } from "./auth-routes";
import {
	type AuthCustomerResponseDto,
	type AuthSessionResponseDto,
	type SignOutResponseDto,
	toCustomerResponseDto,
} from "./customer-response.dto";
import { SessionAuthenticator } from "./session-authenticator";
import {
	createExpiredSessionCookie,
	createSessionCookie,
	readSessionCookie,
	type SessionCookieSettings,
} from "./session-cookie";

const validationProblemContent = {
	[PROBLEM_JSON_MEDIA_TYPE]: { schema: validationProblemOpenApiSchema },
};

const unauthenticatedProblemContent = {
	[PROBLEM_JSON_MEDIA_TYPE]: {
		schema: problemDetailsOpenApiSchema({
			types: [authProblems.unauthenticated.type],
			status: HttpStatus.UNAUTHORIZED,
		}),
	},
};

type HttpResponse = {
	setHeader(name: string, value: string): void;
};

@ApiTags("Auth")
@Controller(AUTH_CONTROLLER_PATH)
export class AuthController {
	constructor(
		@Inject(SignUpUseCase)
		private readonly signUpUseCase: SignUpUseCase,
		@Inject(SignInUseCase)
		private readonly signInUseCase: SignInUseCase,
		@Inject(SignOutUseCase)
		private readonly signOutUseCase: SignOutUseCase,
		@Inject(SessionAuthenticator)
		private readonly sessionAuthenticator: SessionAuthenticator,
		@Inject(ConfigService)
		private readonly configService: AppConfigService,
	) {}

	@Post(authRoutes.signUp)
	@ApiOperation({ summary: "Create a customer account" })
	@ApiBody({ schema: signUpBodyOpenApiSchema })
	@ApiCreatedResponse({
		description: "Customer created.",
		schema: authCustomerResponseOpenApiSchema,
	})
	@ApiBadRequestResponse({
		description: "The request body is invalid.",
		content: {
			[PROBLEM_JSON_MEDIA_TYPE]: {
				schema: {
					oneOf: [
						validationProblemOpenApiSchema,
						problemDetailsOpenApiSchema({
							types: [
								authProblems.invalidCompanyName.type,
								authProblems.invalidEmail.type,
								authProblems.invalidPassword.type,
							],
							status: HttpStatus.BAD_REQUEST,
						}),
					],
				},
			},
		},
	})
	@ApiConflictResponse({
		description: "A customer already uses this email.",
		content: {
			[PROBLEM_JSON_MEDIA_TYPE]: {
				schema: problemDetailsOpenApiSchema({
					types: [authProblems.customerAlreadyExists.type],
					status: HttpStatus.CONFLICT,
				}),
			},
		},
	})
	async signUp(
		@Body(new ZodValidationPipe(signUpRequestSchema)) request: SignUpRequest,
	): Promise<AuthCustomerResponseDto> {
		const result = await this.signUpUseCase.execute(request);

		if (!result.success) {
			throw new ProblemDetailsException({
				...authProblemBySignUpError[result.error.code],
				detail: result.error.message,
			});
		}

		return { customer: toCustomerResponseDto({ customer: result.value }) };
	}

	@Post(authRoutes.signIn)
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: "Sign in and receive a session cookie" })
	@ApiBody({ schema: signInBodyOpenApiSchema })
	@ApiOkResponse({
		description: "Customer signed in.",
		schema: authCustomerResponseOpenApiSchema,
	})
	@ApiBadRequestResponse({
		description: "The request body is invalid.",
		content: validationProblemContent,
	})
	@ApiUnauthorizedResponse({
		description: "The credentials are invalid.",
		content: {
			[PROBLEM_JSON_MEDIA_TYPE]: {
				schema: problemDetailsOpenApiSchema({
					types: [authProblems.invalidCredentials.type],
					status: HttpStatus.UNAUTHORIZED,
				}),
			},
		},
	})
	async signIn(
		@Body(new ZodValidationPipe(signInRequestSchema)) request: SignInRequest,
		@Res({ passthrough: true }) response: HttpResponse,
	): Promise<AuthCustomerResponseDto> {
		const result = await this.signInUseCase.execute(request);

		if (!result.success) {
			throw new ProblemDetailsException({
				...authProblemBySignInError[result.error.code],
				detail: result.error.message,
			});
		}

		const { customer, sessionToken, expiresAt } = result.value;

		response.setHeader(
			"Set-Cookie",
			createSessionCookie({
				...this.cookieSettings,
				sessionToken,
				expiresAt,
			}),
		);

		return { customer: toCustomerResponseDto({ customer }) };
	}

	@Get(authRoutes.me)
	@ApiOperation({ summary: "Get the signed-in customer" })
	@ApiOkResponse({
		description: "Customer returned.",
		schema: authCustomerResponseOpenApiSchema,
	})
	@ApiUnauthorizedResponse({
		description: "Authentication is required.",
		content: unauthenticatedProblemContent,
	})
	async me(
		@Headers("cookie") cookieHeader: string | undefined,
	): Promise<AuthCustomerResponseDto> {
		const customer = await this.sessionAuthenticator.requireCustomer({
			cookieHeader,
		});

		return { customer: toCustomerResponseDto({ customer }) };
	}

	@Get(authRoutes.session)
	@ApiOperation({ summary: "Get the current session, if any" })
	@ApiOkResponse({
		description: "The signed-in customer, or null.",
		schema: authSessionResponseOpenApiSchema,
	})
	async session(
		@Headers("cookie") cookieHeader: string | undefined,
	): Promise<AuthSessionResponseDto> {
		const customer = await this.sessionAuthenticator.findCustomer({
			cookieHeader,
		});

		return {
			customer: customer === null ? null : toCustomerResponseDto({ customer }),
		};
	}

	@Post(authRoutes.signOut)
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: "Sign out and clear the session cookie" })
	@ApiOkResponse({
		description: "Customer signed out.",
		schema: signOutResponseOpenApiSchema,
	})
	async signOut(
		@Headers("cookie") cookieHeader: string | undefined,
		@Res({ passthrough: true }) response: HttpResponse,
	): Promise<SignOutResponseDto> {
		const sessionToken = readSessionCookie({
			cookieHeader,
			cookieName: this.cookieSettings.cookieName,
		});

		if (sessionToken !== null) {
			await this.signOutUseCase.execute({ sessionToken });
		}

		response.setHeader(
			"Set-Cookie",
			createExpiredSessionCookie(this.cookieSettings),
		);

		return { success: true };
	}

	private get cookieSettings(): SessionCookieSettings {
		return {
			cookieName: this.configService.get("AUTH_SESSION_COOKIE_NAME", {
				infer: true,
			}),
			secure:
				this.configService.get("NODE_ENV", { infer: true }) === "production",
		};
	}
}
