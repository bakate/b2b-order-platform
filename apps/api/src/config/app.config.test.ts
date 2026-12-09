import { describe, expect, it } from "vitest";

import { validateAppConfig } from "./app.config";

const databaseUrl = "postgres://app:app@localhost:5432/app";

describe("API configuration: validated once at startup", () => {
	it("Given no variable, when the configuration is validated, then every setting takes its default", () => {
		const config = validateAppConfig({});

		expect(config).toEqual({
			NODE_ENV: "development",
			LOG_LEVEL: "info",
			PERSISTENCE: "memory",
			DATABASE_URL: undefined,
			DATABASE_POOL_MAX: 10,
			PORT: 3000,
			CORS_ORIGIN: undefined,
			API_RATE_LIMIT_TTL_MS: 60_000,
			API_RATE_LIMIT_LIMIT: 100,
			AUTH_SESSION_COOKIE_NAME: "b2b_order_session",
			AUTH_SESSION_TTL_DAYS: 7,
		});
	});

	it("Given numeric settings as text, when the configuration is validated, then they become numbers", () => {
		const config = validateAppConfig({
			PORT: "3100",
			API_RATE_LIMIT_TTL_MS: "120000",
			API_RATE_LIMIT_LIMIT: "50",
		});

		expect(config.PORT).toBe(3100);
		expect(config.API_RATE_LIMIT_TTL_MS).toBe(120_000);
		expect(config.API_RATE_LIMIT_LIMIT).toBe(50);
	});

	it("Given an empty CORS origin, when the configuration is validated, then it is unset", () => {
		expect(validateAppConfig({ CORS_ORIGIN: "" }).CORS_ORIGIN).toBeUndefined();
	});

	it("Given a port that is not a number, when the configuration is validated, then startup fails", () => {
		expect(() => validateAppConfig({ PORT: "not-a-port" })).toThrow(
			"Invalid API environment configuration",
		);
	});

	it("Given a non-PostgreSQL database URL, when the configuration is validated, then startup fails", () => {
		expect(() =>
			validateAppConfig({ DATABASE_URL: "mysql://localhost:3306/app" }),
		).toThrow("DATABASE_URL");
	});

	it("Given a rejected secret, when the configuration is validated, then the error never shows its value", () => {
		const secretUrl = "mysql://root:s3cr3t@db.internal/app";

		expect(() => validateAppConfig({ DATABASE_URL: secretUrl })).toThrow(
			expect.objectContaining({
				message: expect.not.stringContaining("s3cr3t"),
			}),
		);
	});

	it("Given a database URL alone, when the configuration is validated, then persistence stays in memory", () => {
		expect(validateAppConfig({ DATABASE_URL: databaseUrl }).PERSISTENCE).toBe(
			"memory",
		);
	});

	it("Given postgres persistence without a database URL, when the configuration is validated, then startup fails", () => {
		expect(() => validateAppConfig({ PERSISTENCE: "postgres" })).toThrow(
			"DATABASE_URL is required when PERSISTENCE is postgres",
		);
	});

	it("Given production with in-memory persistence, when the configuration is validated, then startup fails", () => {
		expect(() =>
			validateAppConfig({ NODE_ENV: "production", DATABASE_URL: databaseUrl }),
		).toThrow("PERSISTENCE must be postgres in production");
	});

	it("Given production with postgres and a database URL, when the configuration is validated, then it is accepted", () => {
		const config = validateAppConfig({
			NODE_ENV: "production",
			PERSISTENCE: "postgres",
			DATABASE_URL: databaseUrl,
		});

		expect(config.PERSISTENCE).toBe("postgres");
	});
});
