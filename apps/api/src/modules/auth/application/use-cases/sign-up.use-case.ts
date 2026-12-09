import { randomUUID } from "node:crypto";
import type {
	CustomerAlreadyExistsError,
	CustomerRepository,
} from "#src/modules/auth/application/ports/customer-repository.port";
import {
	Customer,
	type CustomerError,
} from "#src/modules/auth/domain/customer";
import { hashPassword } from "#src/modules/auth/domain/password-hasher";
import { minimumPasswordLength } from "#src/modules/auth/domain/password-policy";
import { failure, type Result } from "#src/shared/result";

type SignUpCommand = {
	readonly companyName: string;
	readonly email: string;
	readonly password: string;
};

type SignUpError =
	| CustomerAlreadyExistsError
	| CustomerError
	| {
			readonly code: "INVALID_PASSWORD";
			readonly message: string;
	  };

export class SignUpUseCase {
	constructor(private readonly customerRepository: CustomerRepository) {}

	async execute({
		companyName,
		email,
		password,
	}: SignUpCommand): Promise<Result<Customer, SignUpError>> {
		if (password.length < minimumPasswordLength) {
			return failure({
				error: {
					code: "INVALID_PASSWORD",
					message: `Password must contain at least ${minimumPasswordLength} characters.`,
				},
			});
		}

		const customerResult = Customer.create({
			id: randomUUID(),
			companyName,
			email,
			passwordHash: await hashPassword({ password }),
			now: new Date(),
		});

		if (!customerResult.success) {
			return customerResult;
		}

		return this.customerRepository.add({ customer: customerResult.value });
	}
}
