import type { CustomerRepository } from "#src/modules/auth/application/ports/customer-repository.port";
import type { SessionRepository } from "#src/modules/auth/application/ports/session-repository.port";
import {
	createSessionToken,
	hashSessionToken,
} from "#src/modules/auth/application/session-token";
import {
	type Customer,
	normalizeEmail,
} from "#src/modules/auth/domain/customer";
import { verifyPassword } from "#src/modules/auth/domain/password-hasher";
import type { Clock } from "#src/shared/application/ports/clock";
import type { IdGenerator } from "#src/shared/application/ports/id-generator";
import { failure, type Result, success } from "#src/shared/result";

const millisecondsPerDay = 24 * 60 * 60 * 1000;

type SignInCommand = {
	readonly email: string;
	readonly password: string;
};

type AuthenticatedCustomer = {
	readonly customer: Customer;
	readonly sessionToken: string;
	readonly expiresAt: Date;
};

export type SignInError = {
	readonly code: "INVALID_CREDENTIALS";
	readonly message: string;
};

type SignInDependencies = {
	readonly customerRepository: CustomerRepository;
	readonly sessionRepository: SessionRepository;
	readonly sessionTtlDays: number;
	readonly clock: Clock;
	readonly idGenerator: IdGenerator;
};

export class SignInUseCase {
	constructor(private readonly dependencies: SignInDependencies) {}

	async execute({
		email,
		password,
	}: SignInCommand): Promise<Result<AuthenticatedCustomer, SignInError>> {
		const { customerRepository, sessionRepository, sessionTtlDays, clock } =
			this.dependencies;
		const customer = await customerRepository.findByEmail({
			email: normalizeEmail(email),
		});

		if (
			customer === null ||
			!(await verifyPassword({ password, passwordHash: customer.passwordHash }))
		) {
			return failure({
				error: {
					code: "INVALID_CREDENTIALS",
					message: "Email or password is invalid.",
				},
			});
		}

		const sessionToken = createSessionToken();
		const now = clock.now();
		const expiresAt = new Date(
			now.getTime() + sessionTtlDays * millisecondsPerDay,
		);

		await sessionRepository.save({
			session: {
				id: this.dependencies.idGenerator.generate(),
				customerId: customer.id,
				tokenHash: hashSessionToken({ sessionToken }),
				expiresAt,
				createdAt: now,
			},
		});

		return success({ value: { customer, sessionToken, expiresAt } });
	}
}
