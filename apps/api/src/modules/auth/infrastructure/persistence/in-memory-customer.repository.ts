import type {
	CustomerAlreadyExistsError,
	CustomerRepository,
} from "#src/modules/auth/application/ports/customer-repository.port";
import type { Customer } from "#src/modules/auth/domain/customer";
import { failure, type Result, success } from "#src/shared/result";
import { customerAlreadyExistsError } from "./drizzle-customer.repository";

export class InMemoryCustomerRepository implements CustomerRepository {
	private readonly customersByEmail = new Map<string, Customer>();
	private readonly customersById = new Map<string, Customer>();

	async add({
		customer,
	}: {
		readonly customer: Customer;
	}): Promise<Result<Customer, CustomerAlreadyExistsError>> {
		if (this.customersByEmail.has(customer.email)) {
			return failure({ error: customerAlreadyExistsError });
		}

		this.customersByEmail.set(customer.email, customer);
		this.customersById.set(customer.id, customer);

		return success({ value: customer });
	}

	async findByEmail({
		email,
	}: {
		readonly email: string;
	}): Promise<Customer | null> {
		return this.customersByEmail.get(email) ?? null;
	}

	async findById({
		customerId,
	}: {
		readonly customerId: string;
	}): Promise<Customer | null> {
		return this.customersById.get(customerId) ?? null;
	}
}
