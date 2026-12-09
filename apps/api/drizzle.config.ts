import { defineConfig } from "drizzle-kit";

import { loadEnvFile } from "./src/config/load-env-file";

loadEnvFile();

export default defineConfig({
	dialect: "postgresql",
	schema: "./src/shared/infrastructure/database/schema.ts",
	out: "./drizzle",
	dbCredentials: {
		url:
			process.env.DATABASE_URL ??
			"postgres://b2b_order_platform:b2b_order_platform@localhost:5432/b2b_order_platform",
	},
	strict: true,
	verbose: true,
});
