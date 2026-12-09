import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { REQUEST_ID_HEADER } from "#src/shared/infrastructure/logging/request-id";
import {
	PROBLEM_JSON_MEDIA_TYPE,
	requestProblems,
} from "#src/shared/presentation/problem-details";
import {
	createSystemUnderTest,
	type SystemUnderTest,
} from "./create-system-under-test";

const uuidPattern =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe("Health and HTTP plumbing", () => {
	let system: SystemUnderTest;

	beforeEach(async () => {
		system = await createSystemUnderTest();
	});

	afterEach(async () => {
		await system.close();
	});

	it("Given a running API, when health is checked, then it reports ok", async () => {
		const response = await system.checkHealth();

		expect(response.status).toBe(200);
		expect(response.body).toEqual({ status: "ok" });
	});

	it("Given a caller request id, when health is checked, then the same id is returned", async () => {
		const response = await system.checkHealth({ requestId: "trace-me-123" });

		expect(response.headers[REQUEST_ID_HEADER]).toBe("trace-me-123");
	});

	it("Given an unsafe request id, when health is checked, then a generated id replaces it", async () => {
		const response = await system.checkHealth({
			requestId: `forged\tlevel=fatal ${"x".repeat(200)}`,
		});

		expect(response.headers[REQUEST_ID_HEADER]).toMatch(uuidPattern);
	});

	it("Given an unknown route, when it is requested, then the API answers a not-found problem", async () => {
		const response = await system.requestUnknownRoute();

		expect(response.status).toBe(404);
		expect(response.headers["content-type"]).toContain(PROBLEM_JSON_MEDIA_TYPE);
		expect(response.body).toMatchObject({
			type: requestProblems.notFound.type,
			status: 404,
		});
	});
});
