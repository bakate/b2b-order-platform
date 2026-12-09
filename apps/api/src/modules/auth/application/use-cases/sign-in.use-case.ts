import { randomUUID } from "node:crypto";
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

type SignInError = {
	readonly code: "INVALID_CREDENTIALS";
	readonly message: string;
};

export class SignInUseCase {
	constructor(
		private readonly customerRepository: CustomerRepository,
		private readonly sessionRepository: SessionRepository,
		private readonly sessionTtlDays: number,
	) {}

	async execute({
		email,
		password,
	}: SignInCommand): Promise<Result<AuthenticatedCustomer, SignInError>> {
		const customer = await this.customerRepository.findByEmail({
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
		const now = new Date();
		const expiresAt = new Date(
			now.getTime() + this.sessionTtlDays * millisecondsPerDay,
		);

		await this.sessionRepository.save({
			session: {
				id: randomUUID(),
				customerId: customer.id,
				tokenHash: hashSessionToken({ sessionToken }),
				expiresAt,
				createdAt: now,
			},
		});

		return success({ value: { customer, sessionToken, expiresAt } });
	}
}
