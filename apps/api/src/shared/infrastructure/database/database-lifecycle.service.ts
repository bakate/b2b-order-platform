import {
	Inject,
	Injectable,
	type OnApplicationShutdown,
	type OnModuleInit,
} from "@nestjs/common";
import type { Pool } from "pg";

import { DATABASE_POOL } from "./database-pool.provider";
import { databaseSchemaSql } from "./database-schema";

@Injectable()
export class DatabaseLifecycleService
	implements OnModuleInit, OnApplicationShutdown
{
	constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

	async onModuleInit(): Promise<void> {
		await this.pool.query(databaseSchemaSql);
	}

	async onApplicationShutdown(): Promise<void> {
		await this.pool.end();
	}
}
