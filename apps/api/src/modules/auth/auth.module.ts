import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type { AppConfigService } from "#src/config/app.config";
import { CLOCK, type Clock } from "#src/shared/application/ports/clock";
import {
	ID_GENERATOR,
	type IdGenerator,
} from "#src/shared/application/ports/id-generator";

import { DatabaseModule } from "#src/shared/infrastructure/database/database.module";
import type { CustomerRepository } from "./application/ports/customer-repository.port";
import type { SessionRepository } from "./application/ports/session-repository.port";
import { GetCurrentCustomerUseCase } from "./application/use-cases/get-current-customer.use-case";
import { SignInUseCase } from "./application/use-cases/sign-in.use-case";
import { SignOutUseCase } from "./application/use-cases/sign-out.use-case";
import { SignUpUseCase } from "./application/use-cases/sign-up.use-case";
import { PostgresCustomerRepository } from "./infrastructure/persistence/postgres-customer.repository";
import { PostgresSessionRepository } from "./infrastructure/persistence/postgres-session.repository";
import { AuthController } from "./presentation/http/auth.controller";
import { SessionAuthenticator } from "./presentation/http/session-authenticator";

const CUSTOMER_REPOSITORY = Symbol("CUSTOMER_REPOSITORY");
const SESSION_REPOSITORY = Symbol("SESSION_REPOSITORY");

@Module({
	imports: [DatabaseModule],
	controllers: [AuthController],
	providers: [
		{
			provide: CUSTOMER_REPOSITORY,
			useClass: PostgresCustomerRepository,
		},
		{
			provide: SESSION_REPOSITORY,
			useClass: PostgresSessionRepository,
		},
		{
			provide: SignUpUseCase,
			inject: [CUSTOMER_REPOSITORY, CLOCK, ID_GENERATOR],
			useFactory: (
				customerRepository: CustomerRepository,
				clock: Clock,
				idGenerator: IdGenerator,
			) => new SignUpUseCase({ customerRepository, clock, idGenerator }),
		},
		{
			provide: SignInUseCase,
			inject: [
				CUSTOMER_REPOSITORY,
				SESSION_REPOSITORY,
				ConfigService,
				CLOCK,
				ID_GENERATOR,
			],
			useFactory: (
				customerRepository: CustomerRepository,
				sessionRepository: SessionRepository,
				configService: AppConfigService,
				clock: Clock,
				idGenerator: IdGenerator,
			) =>
				new SignInUseCase({
					customerRepository,
					sessionRepository,
					sessionTtlDays: configService.get("AUTH_SESSION_TTL_DAYS", {
						infer: true,
					}),
					clock,
					idGenerator,
				}),
		},
		{
			provide: SignOutUseCase,
			inject: [SESSION_REPOSITORY],
			useFactory: (sessionRepository: SessionRepository) =>
				new SignOutUseCase({ sessionRepository }),
		},
		{
			provide: GetCurrentCustomerUseCase,
			inject: [CUSTOMER_REPOSITORY, SESSION_REPOSITORY, CLOCK],
			useFactory: (
				customerRepository: CustomerRepository,
				sessionRepository: SessionRepository,
				clock: Clock,
			) =>
				new GetCurrentCustomerUseCase({
					customerRepository,
					sessionRepository,
					clock,
				}),
		},
		SessionAuthenticator,
	],
	exports: [SessionAuthenticator],
})
export class AuthModule {}
