import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type { AppConfigService } from "#src/config/app.config";
import { CLOCK, type Clock } from "#src/shared/application/ports/clock";
import {
	ID_GENERATOR,
	type IdGenerator,
} from "#src/shared/application/ports/id-generator";
import {
	DATABASE,
	type Database,
} from "#src/shared/infrastructure/database/database.module";
import {
	CUSTOMER_REPOSITORY,
	type CustomerRepository,
} from "./application/ports/customer-repository.port";
import {
	SESSION_REPOSITORY,
	type SessionRepository,
} from "./application/ports/session-repository.port";
import { GetCurrentCustomerUseCase } from "./application/use-cases/get-current-customer.use-case";
import { SignInUseCase } from "./application/use-cases/sign-in.use-case";
import { SignOutUseCase } from "./application/use-cases/sign-out.use-case";
import { SignUpUseCase } from "./application/use-cases/sign-up.use-case";
import { DrizzleCustomerRepository } from "./infrastructure/persistence/drizzle-customer.repository";
import { DrizzleSessionRepository } from "./infrastructure/persistence/drizzle-session.repository";
import { InMemoryCustomerRepository } from "./infrastructure/persistence/in-memory-customer.repository";
import { InMemorySessionRepository } from "./infrastructure/persistence/in-memory-session.repository";
import { AuthController } from "./presentation/http/auth.controller";
import { SessionAuthenticator } from "./presentation/http/session-authenticator";

@Module({
	controllers: [AuthController],
	providers: [
		{
			provide: CUSTOMER_REPOSITORY,
			inject: [DATABASE],
			useFactory: (database: Database | null): CustomerRepository =>
				database === null
					? new InMemoryCustomerRepository()
					: new DrizzleCustomerRepository(database),
		},
		{
			provide: SESSION_REPOSITORY,
			inject: [DATABASE],
			useFactory: (database: Database | null): SessionRepository =>
				database === null
					? new InMemorySessionRepository()
					: new DrizzleSessionRepository(database),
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
