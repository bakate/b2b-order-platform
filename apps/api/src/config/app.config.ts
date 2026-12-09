import type { ConfigService } from "@nestjs/config";
import { z } from "zod";

const defaultPort = 3000;
const defaultRateLimitTtlMs = 60_000;
const defaultRateLimitLimit = 100;
const defaultSessionCookieName = "b2b_order_session";
const defaultSessionTtlDays = 7;
const defaultDatabasePoolMax = 10;

const emptyToUndefined = (value: unknown): unknown =>
	value === "" ? undefined : value;

const secretsSchema = z.object({
	DATABASE_URL: z.preprocess(
		emptyToUndefined,
		z
			.string()
			.trim()
			.regex(/^postgres(ql)?:\/\//, "Must be a postgres:// connection string")
			.optional(),
	),
});

const settingsSchema = z.object({
	NODE_ENV: z
		.enum(["development", "test", "production"])
		.default("development"),
	LOG_LEVEL: z
		.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
		.default("info"),
	PERSISTENCE: z.preprocess(
		emptyToUndefined,
		z.enum(["memory", "postgres"]).default("memory"),
	),
	DATABASE_POOL_MAX: z.coerce
		.number()
		.int()
		.positive()
		.default(defaultDatabasePoolMax),
	PORT: z.coerce.number().int().positive().default(defaultPort),
	CORS_ORIGIN: z.preprocess(
		emptyToUndefined,
		z.string().trim().min(1).optional(),
	),
	API_RATE_LIMIT_TTL_MS: z.coerce
		.number()
		.int()
		.positive()
		.default(defaultRateLimitTtlMs),
	API_RATE_LIMIT_LIMIT: z.coerce
		.number()
		.int()
		.positive()
		.default(defaultRateLimitLimit),
	AUTH_SESSION_COOKIE_NAME: z
		.string()
		.trim()
		.min(1)
		.default(defaultSessionCookieName),
	AUTH_SESSION_TTL_DAYS: z.coerce
		.number()
		.int()
		.positive()
		.default(defaultSessionTtlDays),
});

const appConfigSchema = z
	.object({ ...secretsSchema.shape, ...settingsSchema.shape })
	.superRefine((config, context) => {
		if (config.NODE_ENV === "production" && config.PERSISTENCE !== "postgres") {
			context.addIssue({
				code: "custom",
				path: ["PERSISTENCE"],
				message: "PERSISTENCE must be postgres in production",
			});
		}

		if (
			config.PERSISTENCE === "postgres" &&
			config.DATABASE_URL === undefined
		) {
			context.addIssue({
				code: "custom",
				path: ["DATABASE_URL"],
				message: "DATABASE_URL is required when PERSISTENCE is postgres",
			});
		}
	});

export type AppConfig = z.infer<typeof appConfigSchema>;

export type AppConfigService = ConfigService<AppConfig, true>;

export function validateAppConfig(config: Record<string, unknown>): AppConfig {
	const result = appConfigSchema.safeParse(config);

	if (result.success) {
		return result.data;
	}

	// Issues carry the path and our message only, never the rejected value: a secret stays out of the logs.
	const message = result.error.issues
		.map((issue) => `${issue.path.join(".")}: ${issue.message}`)
		.join("; ");

	throw new Error(`Invalid API environment configuration: ${message}`);
}
