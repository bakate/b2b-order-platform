import type { Customer } from "#src/modules/auth/domain/customer";
import type { Result } from "#src/shared/result";

export type CustomerAlreadyExistsError = {
	readonly code: "CUSTOMER_ALREADY_EXISTS";
	readonly message: string;
};

export type CustomerRepository = {
	/** Fails when the email is already used, even by a concurrent sign-up. */
	add(params: {
		readonly customer: Customer;
	}): Promise<Result<Customer, CustomerAlreadyExistsError>>;
	findByEmail(params: { readonly email: string }): Promise<Customer | null>;
	findById(params: { readonly customerId: string }): Promise<Customer | null>;
};

export const CUSTOMER_REPOSITORY = Symbol("CUSTOMER_REPOSITORY");
