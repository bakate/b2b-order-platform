import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { minimumPasswordLength } from "#src/modules/auth/domain/password-policy";
import { authProblems } from "#src/modules/auth/presentation/http/auth-problems";
import { requestProblems } from "#src/shared/presentation/problem-details";
import {
	createSystemUnderTest,
	type SystemUnderTest,
} from "./create-system-under-test";

const email = "buyer@acme.test";

describe("Customer accounts HTTP API", () => {
	let system: SystemUnderTest;

	beforeEach(async () => {
		system = await createSystemUnderTest();
	});

	afterEach(async () => {
		await system.close();
	});

	it("Given a new email, when a customer signs up, then the account is created with a normalized email", async () => {
		const response = await system.signUp({
			companyName: "  Acme  ",
			email: "Buyer@Acme.test",
			password: "correct-horse",
		});

		expect(response.status).toBe(201);
		expect(response.body.customer).toMatchObject({
			companyName: "Acme",
			email,
		});
	});

	it("Given an email already used, when a customer signs up, then the problem is a conflict", async () => {
		await system.signUpBuyer({ email });

		const response = await system.signUpBuyer({ email: email.toUpperCase() });

		expect(response.status).toBe(409);
		expect(response.body.type).toBe(authProblems.customerAlreadyExists.type);
	});

	it("Given invalid fields, when a customer signs up, then every invalid field is reported", async () => {
		const response = await system.signUp({
			email: "not-an-email",
			password: "1",
		});

		expect(response.status).toBe(400);
		expect(response.body).toMatchObject({ type: requestProblems.invalid.type });
		expect(response.body.errors).toEqual([
			{ in: "body", pointer: "/companyName", code: "required" },
			{
				in: "body",
				pointer: "/email",
				code: "invalid_format",
				params: { format: "email" },
			},
			{
				in: "body",
				pointer: "/password",
				code: "too_short",
				params: { minimum: minimumPasswordLength },
			},
		]);
	});

	it("Given a wrong password, when the customer signs in, then the credentials are rejected", async () => {
		await system.signUpBuyer({ email });

		const response = await system.signIn({ email, password: "wrong-password" });

		expect(response.status).toBe(401);
		expect(response.body.type).toBe(authProblems.invalidCredentials.type);
	});

	it("Given a signed-up customer, when they sign in, then an HttpOnly session cookie identifies them", async () => {
		await system.signUpBuyer({ email });

		const buyer = await system.signInAs({ email });

		expect(buyer.response.status).toBe(200);
		expect(buyer.response.headers["set-cookie"]?.[0]).toContain("HttpOnly");
		expect((await buyer.getSession()).body.customer).toMatchObject({ email });
	});

	it("Given a signed-in customer, when they sign out, then the session is gone", async () => {
		await system.signUpBuyer({ email });
		const buyer = await system.signInAs({ email });

		await buyer.signOut();

		expect((await buyer.getSession()).body).toEqual({ customer: null });
	});

	it("Given a signed-out session, when its old cookie is replayed, then nobody is signed in", async () => {
		await system.signUpBuyer({ email });
		const buyer = await system.signInAs({ email });

		await buyer.signOut();

		expect(
			(await system.getSessionWithCookie(buyer.sessionCookie)).body,
		).toEqual({ customer: null });
	});

	it("Given a session older than its lifetime, when the session is read, then nobody is signed in", async () => {
		await system.signUpBuyer({ email });
		const buyer = await system.signInAs({ email });

		system.passTime({ days: 8 });

		expect((await buyer.getSession()).body).toEqual({ customer: null });
	});
});
