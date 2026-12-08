import { randomUUID } from "node:crypto";

import { failure, type Result } from "../../../../shared/result";
import { Customer, type CustomerError } from "../../domain/customer";
import { hashPassword } from "../../domain/password-hasher";
import { minimumPasswordLength } from "../../domain/password-policy";
import type {
	CustomerAlreadyExistsError,
	CustomerRepository,
} from "../ports/customer-repository.port";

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
