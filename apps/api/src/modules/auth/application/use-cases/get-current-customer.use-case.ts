import { failure, type Result, success } from "../../../../shared/result";
import type { Customer } from "../../domain/customer";
import type { CustomerRepository } from "../ports/customer-repository.port";
import type { SessionRepository } from "../ports/session-repository.port";
import { hashSessionToken } from "../session-token";

type GetCurrentCustomerQuery = {
	readonly sessionToken: string;
};

type GetCurrentCustomerError = {
	readonly code: "UNAUTHENTICATED";
	readonly message: string;
};

export class GetCurrentCustomerUseCase {
	constructor(
		private readonly customerRepository: CustomerRepository,
		private readonly sessionRepository: SessionRepository,
	) {}

	async execute({
		sessionToken,
	}: GetCurrentCustomerQuery): Promise<
		Result<Customer, GetCurrentCustomerError>
	> {
		const session = await this.sessionRepository.findByTokenHash({
			tokenHash: hashSessionToken({ sessionToken }),
		});
		const customer =
			session === null || session.expiresAt.getTime() <= Date.now()
				? null
				: await this.customerRepository.findById({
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
