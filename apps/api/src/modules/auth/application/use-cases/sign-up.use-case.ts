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
import type { Clock } from "#src/shared/application/ports/clock";
import type { IdGenerator } from "#src/shared/application/ports/id-generator";
import { failure, type Result } from "#src/shared/result";

type SignUpCommand = {
	readonly companyName: string;
	readonly email: string;
	readonly password: string;
};

export type SignUpError =
	| CustomerAlreadyExistsError
	| CustomerError
	| {
			readonly code: "INVALID_PASSWORD";
			readonly message: string;
	  };

type SignUpDependencies = {
	readonly customerRepository: CustomerRepository;
	readonly clock: Clock;
	readonly idGenerator: IdGenerator;
};

export class SignUpUseCase {
	constructor(private readonly dependencies: SignUpDependencies) {}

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
			id: this.dependencies.idGenerator.generate(),
			companyName,
			email,
			passwordHash: await hashPassword({ password }),
			now: this.dependencies.clock.now(),
		});

		if (!customerResult.success) {
			return customerResult;
		}

		return this.dependencies.customerRepository.add({
			customer: customerResult.value,
		});
	}
}
