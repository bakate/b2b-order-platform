import { Logger, type Provider } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Pool } from "pg";

export const DATABASE_POOL = Symbol("DATABASE_POOL");

export const databasePoolProvider: Provider<Pool> = {
	provide: DATABASE_POOL,
	inject: [ConfigService],
	useFactory: (configService: ConfigService) => {
		const pool = new Pool({
			connectionString: configService.getOrThrow<string>("DATABASE_URL"),
		});

		// Without a listener, a lost idle connection would crash the process.
		pool.on("error", (error) => {
			Logger.error(error.message, error.stack, "DatabasePool");
		});

		return pool;
	},
};
