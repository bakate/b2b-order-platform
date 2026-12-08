import { failure, type Result, success } from "../../../shared/result";

export type CustomerError = {
	readonly code: "INVALID_COMPANY_NAME" | "INVALID_EMAIL";
	readonly message: string;
};

type CustomerProperties = {
	readonly id: string;
	readonly companyName: string;
	readonly email: string;
	readonly passwordHash: string;
	readonly createdAt: Date;
};

type CreateCustomerParams = {
	readonly id: string;
	readonly companyName: string;
	readonly email: string;
	readonly passwordHash: string;
	readonly now: Date;
};

export const normalizeEmail = (email: string): string =>
	email.trim().toLowerCase();

export class Customer {
	private constructor(private readonly properties: CustomerProperties) {}

	static create({
		id,
		companyName,
		email,
		passwordHash,
		now,
	}: CreateCustomerParams): Result<Customer, CustomerError> {
		const normalizedCompanyName = companyName.trim();
		const normalizedEmail = normalizeEmail(email);

		if (normalizedCompanyName.length === 0) {
			return failure({
				error: {
					code: "INVALID_COMPANY_NAME",
					message: "Company name cannot be empty.",
				},
			});
		}

		if (!normalizedEmail.includes("@")) {
			return failure({
				error: {
					code: "INVALID_EMAIL",
					message: "Email must be valid.",
				},
			});
		}

		return success({
			value: new Customer({
				id,
				companyName: normalizedCompanyName,
				email: normalizedEmail,
				passwordHash,
				createdAt: now,
			}),
		});
	}

	static fromPersistence(properties: CustomerProperties): Customer {
		return new Customer(properties);
	}

	get id(): string {
		return this.properties.id;
	}

	get companyName(): string {
		return this.properties.companyName;
	}

	get email(): string {
		return this.properties.email;
	}

	get passwordHash(): string {
		return this.properties.passwordHash;
	}

	get createdAt(): Date {
		return new Date(this.properties.createdAt);
	}
}
