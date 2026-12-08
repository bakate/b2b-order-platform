import { z } from "zod";

const defaultPort = 3000;
const defaultRateLimitTtlMs = 60_000;
const defaultRateLimitLimit = 100;
const defaultSessionCookieName = "b2b_order_session";
const defaultSessionTtlDays = 7;
const defaultDatabaseUrl =
	"postgres://b2b_order_platform:b2b_order_platform@localhost:5432/b2b_order_platform";

const appConfigSchema = z.object({
	PORT: z.coerce.number().int().positive().default(defaultPort),
	CORS_ORIGIN: z.string().trim().min(1).optional(),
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
	DATABASE_URL: z.url().default(defaultDatabaseUrl),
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

export type AppConfig = z.infer<typeof appConfigSchema>;

export function validateAppConfig(config: Record<string, unknown>): AppConfig {
	const result = appConfigSchema.safeParse(config);

	if (result.success) {
		return result.data;
	}

	const message = result.error.issues
		.map((issue) => `${issue.path.join(".")}: ${issue.message}`)
		.join("; ");

	throw new Error(`Invalid API environment configuration: ${message}`);
}
