import type { CustomerRepository } from "#src/modules/auth/application/ports/customer-repository.port";
import type {
	SessionRecord,
	SessionRepository,
} from "#src/modules/auth/application/ports/session-repository.port";
import type { Customer } from "#src/modules/auth/domain/customer";
import { failure, success } from "#src/shared/result";

export const createInMemoryCustomerRepository = (): CustomerRepository => {
	const customersByEmail = new Map<string, Customer>();

	return {
		async add({ customer }) {
			if (customersByEmail.has(customer.email)) {
				return failure({
					error: {
						code: "CUSTOMER_ALREADY_EXISTS",
						message: "A customer already exists with this email.",
					},
				});
			}

			customersByEmail.set(customer.email, customer);

			return success({ value: customer });
		},
		async findByEmail({ email }) {
			return customersByEmail.get(email) ?? null;
		},
		async findById({ customerId }) {
			return (
				[...customersByEmail.values()].find(({ id }) => id === customerId) ??
				null
			);
		},
	};
};

export const createInMemorySessionRepository = (): SessionRepository => {
	const sessionsByTokenHash = new Map<string, SessionRecord>();

	return {
		async save({ session }) {
			sessionsByTokenHash.set(session.tokenHash, session);
		},
		async findByTokenHash({ tokenHash }) {
			return sessionsByTokenHash.get(tokenHash) ?? null;
		},
		async deleteByTokenHash({ tokenHash }) {
			sessionsByTokenHash.delete(tokenHash);
		},
	};
};
