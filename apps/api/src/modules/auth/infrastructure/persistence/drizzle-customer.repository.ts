import { eq } from "drizzle-orm";

import type {
	CustomerAlreadyExistsError,
	CustomerRepository,
} from "#src/modules/auth/application/ports/customer-repository.port";
import { Customer } from "#src/modules/auth/domain/customer";
import type { Database } from "#src/shared/infrastructure/database/database.module";
import { failure, type Result, success } from "#src/shared/result";
import { type CustomerRow, customersTable } from "./customer.table";

export class DrizzleCustomerRepository implements CustomerRepository {
	constructor(private readonly database: Database) {}

	async add({
		customer,
	}: {
		readonly customer: Customer;
	}): Promise<Result<Customer, CustomerAlreadyExistsError>> {
		const inserted = await this.database
			.insert(customersTable)
			.values({
				id: customer.id,
				companyName: customer.companyName,
				email: customer.email,
				passwordHash: customer.passwordHash,
				createdAt: customer.createdAt,
			})
			.onConflictDoNothing({ target: customersTable.email })
			.returning({ id: customersTable.id });

		if (inserted.length === 0) {
			return failure({ error: customerAlreadyExistsError });
		}

		return success({ value: customer });
	}

	async findByEmail({
		email,
	}: {
		readonly email: string;
	}): Promise<Customer | null> {
		const [row] = await this.database
			.select()
			.from(customersTable)
			.where(eq(customersTable.email, email))
			.limit(1);

		return row === undefined ? null : toCustomer(row);
	}

	async findById({
		customerId,
	}: {
		readonly customerId: string;
	}): Promise<Customer | null> {
		const [row] = await this.database
			.select()
			.from(customersTable)
			.where(eq(customersTable.id, customerId))
			.limit(1);

		return row === undefined ? null : toCustomer(row);
	}
}

export const customerAlreadyExistsError: CustomerAlreadyExistsError = {
	code: "CUSTOMER_ALREADY_EXISTS",
	message: "A customer already exists with this email.",
};

const toCustomer = (row: CustomerRow): Customer =>
	Customer.fromPersistence({
		id: row.id,
		companyName: row.companyName,
		email: row.email,
		passwordHash: row.passwordHash,
		createdAt: row.createdAt,
	});
