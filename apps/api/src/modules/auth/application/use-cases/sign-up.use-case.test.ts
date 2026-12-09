import { describe, expect, it } from "vitest";
import { InMemoryCustomerRepository } from "#src/modules/auth/infrastructure/persistence/in-memory-customer.repository";
import { createSequentialIdGenerator } from "#src/shared/application/testing/sequential-id-generator";
import { createTestClock } from "#src/shared/application/testing/test-clock";
import { SignUpUseCase } from "./sign-up.use-case";

describe("SignUpUseCase", () => {
	it("creates a customer with a normalized email and company name", async () => {
		const useCase = createSignUpUseCase();

		const result = await useCase.execute({
			companyName: "  Acme  ",
			email: "Buyer@Acme.test",
			password: "correct-horse",
		});

		expect(result).toMatchObject({
			success: true,
			value: { companyName: "Acme", email: "buyer@acme.test" },
		});
	});

	it("rejects a password shorter than 8 characters", async () => {
		const useCase = createSignUpUseCase();

		const result = await useCase.execute({
			companyName: "Acme",
			email: "buyer@acme.test",
			password: "1234567",
		});

		expect(result).toMatchObject({
			success: false,
			error: { code: "INVALID_PASSWORD" },
		});
	});

	it("accepts only one of two simultaneous sign-ups with the same email", async () => {
		const useCase = createSignUpUseCase();
		const command = {
			companyName: "Acme",
			email: "buyer@acme.test",
			password: "correct-horse",
		};

		const results = await Promise.all([
			useCase.execute(command),
			useCase.execute({ ...command, email: "BUYER@acme.test" }),
		]);

		expect(results.filter((result) => result.success)).toHaveLength(1);
		expect(results.find((result) => !result.success)).toMatchObject({
			error: { code: "CUSTOMER_ALREADY_EXISTS" },
		});
	});
});

const createSignUpUseCase = () =>
	new SignUpUseCase({
		customerRepository: new InMemoryCustomerRepository(),
		clock: createTestClock({ now: new Date("2026-01-01T00:00:00Z") }),
		idGenerator: createSequentialIdGenerator(),
	});
