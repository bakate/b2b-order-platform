import { describe, expect, it } from "vitest";

import { validateAppConfig } from "./app.config";

describe("validateAppConfig", () => {
	it("returns defaults when optional variables are missing", () => {
		const config = validateAppConfig({});

		expect(config).toEqual({
			NODE_ENV: "development",
			PORT: 3000,
			CORS_ORIGIN: undefined,
			API_RATE_LIMIT_TTL_MS: 60_000,
			API_RATE_LIMIT_LIMIT: 100,
			DATABASE_URL:
				"postgres://b2b_order_platform:b2b_order_platform@localhost:5432/b2b_order_platform",
			AUTH_SESSION_COOKIE_NAME: "b2b_order_session",
			AUTH_SESSION_TTL_DAYS: 7,
		});
	});

	it("coerces numeric environment variables", () => {
		const config = validateAppConfig({
			PORT: "3100",
			API_RATE_LIMIT_TTL_MS: "120000",
			API_RATE_LIMIT_LIMIT: "50",
		});

		expect(config.PORT).toBe(3100);
		expect(config.API_RATE_LIMIT_TTL_MS).toBe(120_000);
		expect(config.API_RATE_LIMIT_LIMIT).toBe(50);
	});

	it("treats an empty CORS_ORIGIN as unset", () => {
		const config = validateAppConfig({ CORS_ORIGIN: "" });

		expect(config.CORS_ORIGIN).toBeUndefined();
	});

	it("fails fast when numeric variables are invalid", () => {
		expect(() =>
			validateAppConfig({
				PORT: "not-a-port",
			}),
		).toThrow("Invalid API environment configuration");
	});
});
