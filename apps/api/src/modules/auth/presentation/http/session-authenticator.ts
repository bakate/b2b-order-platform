import { Inject, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type { AppConfigService } from "#src/config/app.config";
import { GetCurrentCustomerUseCase } from "#src/modules/auth/application/use-cases/get-current-customer.use-case";
import type { Customer } from "#src/modules/auth/domain/customer";
import { ProblemDetailsException } from "#src/shared/presentation/problem-details";
import { authProblems } from "./auth-problems";
import { readSessionCookie } from "./session-cookie";

type CookieParams = {
	readonly cookieHeader: string | undefined;
};

/** Resolves the customer behind a request's session cookie. */
@Injectable()
export class SessionAuthenticator {
	constructor(
		@Inject(GetCurrentCustomerUseCase)
		private readonly getCurrentCustomerUseCase: GetCurrentCustomerUseCase,
		@Inject(ConfigService)
		private readonly configService: AppConfigService,
	) {}

	async findCustomer({ cookieHeader }: CookieParams): Promise<Customer | null> {
		const sessionToken = readSessionCookie({
			cookieHeader,
			cookieName: this.configService.get("AUTH_SESSION_COOKIE_NAME", {
				infer: true,
			}),
		});

		if (sessionToken === null) {
			return null;
		}

		const result = await this.getCurrentCustomerUseCase.execute({
			sessionToken,
		});

		return result.success ? result.value : null;
	}

	async requireCustomer({ cookieHeader }: CookieParams): Promise<Customer> {
		const customer = await this.findCustomer({ cookieHeader });

		if (customer === null) {
			throw new ProblemDetailsException({
				...authProblems.unauthenticated,
				detail: "The request has no valid session cookie.",
			});
		}

		return customer;
	}
}
