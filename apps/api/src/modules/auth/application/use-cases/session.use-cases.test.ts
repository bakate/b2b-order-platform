import { afterEach, describe, expect, it, vi } from "vitest";

import {
	createInMemoryCustomerRepository,
	createInMemorySessionRepository,
} from "#src/modules/auth/application/testing/in-memory-auth-repositories";
import { GetCurrentCustomerUseCase } from "./get-current-customer.use-case";
import { SignInUseCase } from "./sign-in.use-case";
import { SignOutUseCase } from "./sign-out.use-case";
import { SignUpUseCase } from "./sign-up.use-case";

const credentials = { email: "buyer@acme.test", password: "correct-horse" };

describe("customer session", () => {
	afterEach(() => {
		vi.useRealTimers();
	});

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
		vi.useFakeTimers({
			toFake: ["Date"],
			now: new Date("2026-01-01T00:00:00Z"),
		});
		const { signIn, getCurrentCustomer } = await createSignedUpCustomer();
		const sessionToken = await signIn();

		vi.setSystemTime(new Date("2026-01-07T23:59:59Z"));
		expect(await getCurrentCustomer.execute({ sessionToken })).toMatchObject({
			success: true,
		});

		vi.setSystemTime(new Date("2026-01-08T00:00:00Z"));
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
	const customerRepository = createInMemoryCustomerRepository();
	const sessionRepository = createInMemorySessionRepository();
	const signInUseCase = new SignInUseCase(
		customerRepository,
		sessionRepository,
		7,
	);

	await new SignUpUseCase(customerRepository).execute({
		companyName: "Acme",
		...credentials,
	});

	return {
		signInUseCase,
		signIn: async (): Promise<string> => {
			const result = await signInUseCase.execute(credentials);

			if (!result.success) {
				throw new Error(result.error.message);
			}

			return result.value.sessionToken;
		},
		signOut: new SignOutUseCase(sessionRepository),
		getCurrentCustomer: new GetCurrentCustomerUseCase(
			customerRepository,
			sessionRepository,
		),
	};
};
