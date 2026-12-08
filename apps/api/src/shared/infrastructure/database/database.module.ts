import { Module } from "@nestjs/common";

import { DatabaseLifecycleService } from "./database-lifecycle.service";
import { DATABASE_POOL, databasePoolProvider } from "./database-pool.provider";

@Module({
	providers: [databasePoolProvider, DatabaseLifecycleService],
	exports: [DATABASE_POOL],
})
export class DatabaseModule {}
