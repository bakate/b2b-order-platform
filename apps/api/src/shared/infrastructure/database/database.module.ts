import {
	Global,
	Inject,
	Logger,
	Module,
	type OnApplicationShutdown,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import type { AppConfigService } from "#src/config/app.config";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

export const DATABASE_POOL = Symbol("DATABASE_POOL");
export const DATABASE = Symbol("DATABASE");

const logger = new Logger("Database");

@Global()
@Module({
	providers: [
		{
			provide: DATABASE_POOL,
			inject: [ConfigService],
			useFactory: (configService: AppConfigService): Pool | null => {
				if (configService.get("PERSISTENCE", { infer: true }) === "memory") {
					logger.log("PERSISTENCE=memory: using in-memory repositories.");
					return null;
				}

				const pool = new Pool({
					connectionString: configService.getOrThrow("DATABASE_URL", {
						infer: true,
					}),
					max: configService.get("DATABASE_POOL_MAX", { infer: true }),
				});

				// Without a listener, a lost idle connection would crash the process.
				pool.on("error", (error) => {
					logger.error(error.message, error.stack);
				});

				return pool;
			},
		},
		{
			provide: DATABASE,
			inject: [DATABASE_POOL],
			useFactory: (pool: Pool | null): Database | null =>
				pool === null ? null : drizzle(pool, { schema }),
		},
	],
	exports: [DATABASE, DATABASE_POOL],
})
export class DatabaseModule implements OnApplicationShutdown {
	constructor(@Inject(DATABASE_POOL) private readonly pool: Pool | null) {}

	async onApplicationShutdown(): Promise<void> {
		await this.pool?.end();
	}
}
