import {
	BadRequestException,
	Body,
	Controller,
	Get,
	Headers,
	HttpCode,
	HttpStatus,
	Inject,
	Post,
	Res,
	UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
	ApiBadRequestResponse,
	ApiBody,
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
import { createApiErrorBody } from "#src/shared/presentation/api-error";
import { apiErrorOpenApiSchema } from "#src/shared/presentation/openapi-schema";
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

type HttpResponse = {
	setHeader(name: string, value: string): void;
};

@ApiTags("Auth")
@Controller("auth")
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

	@Post("sign-up")
	@ApiOperation({ summary: "Create a customer account" })
	@ApiBody({ schema: signUpBodyOpenApiSchema })
	@ApiCreatedResponse({
		description: "Customer created.",
		schema: authCustomerResponseOpenApiSchema,
	})
	@ApiBadRequestResponse({
		description: "The request is invalid or the email is already used.",
		schema: apiErrorOpenApiSchema,
	})
	async signUp(
		@Body(new ZodValidationPipe(signUpRequestSchema)) request: SignUpRequest,
	): Promise<AuthCustomerResponseDto> {
		const result = await this.signUpUseCase.execute(request);

		if (!result.success) {
			throw new BadRequestException(createApiErrorBody(result.error));
		}

		return { customer: toCustomerResponseDto({ customer: result.value }) };
	}

	@Post("sign-in")
	@HttpCode(HttpStatus.OK)
	@ApiOperation({ summary: "Sign in and receive a session cookie" })
	@ApiBody({ schema: signInBodyOpenApiSchema })
	@ApiOkResponse({
		description: "Customer signed in.",
		schema: authCustomerResponseOpenApiSchema,
	})
	@ApiBadRequestResponse({
		description: "The request body is invalid.",
		schema: apiErrorOpenApiSchema,
	})
	@ApiUnauthorizedResponse({
		description: "The credentials are invalid.",
		schema: apiErrorOpenApiSchema,
	})
	async signIn(
		@Body(new ZodValidationPipe(signInRequestSchema)) request: SignInRequest,
		@Res({ passthrough: true }) response: HttpResponse,
	): Promise<AuthCustomerResponseDto> {
		const result = await this.signInUseCase.execute(request);

		if (!result.success) {
			throw new UnauthorizedException(createApiErrorBody(result.error));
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

	@Get("me")
	@ApiOperation({ summary: "Get the signed-in customer" })
	@ApiOkResponse({
		description: "Customer returned.",
		schema: authCustomerResponseOpenApiSchema,
	})
	@ApiUnauthorizedResponse({
		description: "Authentication is required.",
		schema: apiErrorOpenApiSchema,
	})
	async me(
		@Headers("cookie") cookieHeader: string | undefined,
	): Promise<AuthCustomerResponseDto> {
		const customer = await this.sessionAuthenticator.requireCustomer({
			cookieHeader,
		});

		return { customer: toCustomerResponseDto({ customer }) };
	}

	@Get("session")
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

	@Post("sign-out")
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
