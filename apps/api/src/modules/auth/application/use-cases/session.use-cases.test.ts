import { describe, expect, it } from "vitest";
import { InMemoryCustomerRepository } from "#src/modules/auth/infrastructure/persistence/in-memory-customer.repository";
import { InMemorySessionRepository } from "#src/modules/auth/infrastructure/persistence/in-memory-session.repository";
import { createSequentialIdGenerator } from "#src/shared/application/testing/sequential-id-generator";
import { createTestClock } from "#src/shared/application/testing/test-clock";
import { GetCurrentCustomerUseCase } from "./get-current-customer.use-case";
import { SignInUseCase } from "./sign-in.use-case";
import { SignOutUseCase } from "./sign-out.use-case";
import { SignUpUseCase } from "./sign-up.use-case";

const credentials = { email: "buyer@acme.test", password: "correct-horse" };

describe("customer session", () => {
	it("identifies the customer who signed in", async () => {
		const { signIn, getCurrentCustomer } = await createSignedUpCustomer();

		const sessionToken = await signIn();

		expect(await getCurrentCustomer.execute({ sessionToken })).toMatchObject({
			success: true,
			value: { email: "buyer@acme.test" },
		});
	});

	it.each([
		{ ...credentials, password: "wrong-password" },
		{ ...credentials, email: "unknown@acme.test" },
	])("rejects invalid credentials for $email", async (invalidCredentials) => {
		const { signInUseCase } = await createSignedUpCustomer();

		expect(await signInUseCase.execute(invalidCredentials)).toMatchObject({
			success: false,
			error: { code: "INVALID_CREDENTIALS" },
		});
	});

	it("rejects an unknown session token", async () => {
		const { getCurrentCustomer } = await createSignedUpCustomer();

		expect(
			await getCurrentCustomer.execute({ sessionToken: "unknown" }),
		).toMatchObject({ success: false, error: { code: "UNAUTHENTICATED" } });
	});

	it("expires the session after the configured number of days", async () => {
		const { signIn, getCurrentCustomer, clock } =
			await createSignedUpCustomer();
		const sessionToken = await signIn();

		clock.setNow(new Date("2026-01-07T23:59:59Z"));
		expect(await getCurrentCustomer.execute({ sessionToken })).toMatchObject({
			success: true,
		});

		clock.setNow(new Date("2026-01-08T00:00:00Z"));
		expect(await getCurrentCustomer.execute({ sessionToken })).toMatchObject({
			success: false,
			error: { code: "UNAUTHENTICATED" },
		});
	});

	it("ends the session on sign-out", async () => {
		const { signIn, signOut, getCurrentCustomer } =
			await createSignedUpCustomer();
		const sessionToken = await signIn();

		await signOut.execute({ sessionToken });

		expect(await getCurrentCustomer.execute({ sessionToken })).toMatchObject({
			success: false,
			error: { code: "UNAUTHENTICATED" },
		});
	});
});

const createSignedUpCustomer = async () => {
	const customerRepository = new InMemoryCustomerRepository();
	const sessionRepository = new InMemorySessionRepository();
	const clock = createTestClock({ now: new Date("2026-01-01T00:00:00Z") });
	const idGenerator = createSequentialIdGenerator();
	const signInUseCase = new SignInUseCase({
		customerRepository,
		sessionRepository,
		sessionTtlDays: 7,
		clock,
		idGenerator,
	});

	await new SignUpUseCase({ customerRepository, clock, idGenerator }).execute({
		companyName: "Acme",
		...credentials,
	});

	return {
		clock,
		signInUseCase,
		signIn: async (): Promise<string> => {
			const result = await signInUseCase.execute(credentials);

			if (!result.success) {
				throw new Error(result.error.message);
			}

			return result.value.sessionToken;
		},
		signOut: new SignOutUseCase({ sessionRepository }),
		getCurrentCustomer: new GetCurrentCustomerUseCase({
			customerRepository,
			sessionRepository,
			clock,
		}),
	};
};
