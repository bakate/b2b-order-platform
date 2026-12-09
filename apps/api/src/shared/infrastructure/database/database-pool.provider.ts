import { Logger, type Provider } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Pool } from "pg";

import type { AppConfigService } from "#src/config/app.config";

export const DATABASE_POOL = Symbol("DATABASE_POOL");

export const databasePoolProvider: Provider<Pool> = {
	provide: DATABASE_POOL,
	inject: [ConfigService],
	useFactory: (configService: AppConfigService) => {
		const pool = new Pool({
			connectionString: configService.get("DATABASE_URL", { infer: true }),
		});

		// Without a listener, a lost idle connection would crash the process.
		pool.on("error", (error) => {
			Logger.error(error.message, error.stack, "DatabasePool");
		});

		return pool;
	},
};
