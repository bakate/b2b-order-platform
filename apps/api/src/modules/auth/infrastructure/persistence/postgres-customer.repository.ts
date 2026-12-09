import { Inject, Injectable } from "@nestjs/common";
import type { Pool } from "pg";
import type {
	CustomerAlreadyExistsError,
	CustomerRepository,
} from "#src/modules/auth/application/ports/customer-repository.port";
import { Customer } from "#src/modules/auth/domain/customer";
import { DATABASE_POOL } from "#src/shared/infrastructure/database/database-pool.provider";
import { failure, type Result, success } from "#src/shared/result";

type CustomerRow = {
	readonly id: string;
	readonly company_name: string;
	readonly email: string;
	readonly password_hash: string;
	readonly created_at: Date;
};

@Injectable()
export class PostgresCustomerRepository implements CustomerRepository {
	constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

	async add({
		customer,
	}: {
		readonly customer: Customer;
	}): Promise<Result<Customer, CustomerAlreadyExistsError>> {
		const result = await this.pool.query(
			`
				insert into customers (id, company_name, email, password_hash, created_at)
				values ($1, $2, $3, $4, $5)
				on conflict (email) do nothing
			`,
			[
				customer.id,
				customer.companyName,
				customer.email,
				customer.passwordHash,
				customer.createdAt,
			],
		);

		if (result.rowCount === 0) {
			return failure({
				error: {
					code: "CUSTOMER_ALREADY_EXISTS",
					message: "A customer already exists with this email.",
				},
			});
		}

		return success({ value: customer });
	}

	async findByEmail({
		email,
	}: {
		readonly email: string;
	}): Promise<Customer | null> {
		const result = await this.pool.query<CustomerRow>(
			`
				select id, company_name, email, password_hash, created_at
				from customers
				where email = $1
			`,
			[email],
		);

		return toCustomer(result.rows[0]);
	}

	async findById({
		customerId,
	}: {
		readonly customerId: string;
	}): Promise<Customer | null> {
		const result = await this.pool.query<CustomerRow>(
			`
				select id, company_name, email, password_hash, created_at
				from customers
				where id = $1
			`,
			[customerId],
		);

		return toCustomer(result.rows[0]);
	}
}

const toCustomer = (row: CustomerRow | undefined): Customer | null =>
	row === undefined
		? null
		: Customer.fromPersistence({
				id: row.id,
				companyName: row.company_name,
				email: row.email,
				passwordHash: row.password_hash,
				createdAt: row.created_at,
			});
