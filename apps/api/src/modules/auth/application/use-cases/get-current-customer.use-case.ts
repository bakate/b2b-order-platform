import type { CustomerRepository } from "#src/modules/auth/application/ports/customer-repository.port";
import type { SessionRepository } from "#src/modules/auth/application/ports/session-repository.port";
import { hashSessionToken } from "#src/modules/auth/application/session-token";
import type { Customer } from "#src/modules/auth/domain/customer";
import type { Clock } from "#src/shared/application/ports/clock";
import { failure, type Result, success } from "#src/shared/result";

type GetCurrentCustomerQuery = {
	readonly sessionToken: string;
};

type GetCurrentCustomerError = {
	readonly code: "UNAUTHENTICATED";
	readonly message: string;
};

type GetCurrentCustomerDependencies = {
	readonly customerRepository: CustomerRepository;
	readonly sessionRepository: SessionRepository;
	readonly clock: Clock;
};

export class GetCurrentCustomerUseCase {
	constructor(private readonly dependencies: GetCurrentCustomerDependencies) {}

	async execute({
		sessionToken,
	}: GetCurrentCustomerQuery): Promise<
		Result<Customer, GetCurrentCustomerError>
	> {
		const { customerRepository, sessionRepository, clock } = this.dependencies;
		const session = await sessionRepository.findByTokenHash({
			tokenHash: hashSessionToken({ sessionToken }),
		});
		const customer =
			session === null || session.expiresAt.getTime() <= clock.now().getTime()
				? null
				: await customerRepository.findById({
						customerId: session.customerId,
					});

		if (customer === null) {
			return failure({
				error: {
					code: "UNAUTHENTICATED",
					message: "Authentication is required.",
				},
			});
		}

		return success({ value: customer });
	}
}
