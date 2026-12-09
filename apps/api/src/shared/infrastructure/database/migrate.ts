import { resolve } from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

import { loadEnvFile } from "#src/config/load-env-file";
import { catalogSeed } from "#src/modules/catalog/infrastructure/persistence/catalog-seed";
import { productsTable } from "#src/modules/catalog/infrastructure/persistence/product.table";

loadEnvFile();

async function runMigrations(): Promise<void> {
	const connectionString = process.env.DATABASE_URL;

	if (connectionString === undefined || connectionString.length === 0) {
		throw new Error("DATABASE_URL is required to run migrations.");
	}

	const pool = new Pool({ connectionString, max: 1 });

	try {
		const database = drizzle(pool);

		await migrate(database, {
			migrationsFolder: resolve(__dirname, "../../../../drizzle"),
		});
		await database
			.insert(productsTable)
			.values([...catalogSeed])
			.onConflictDoNothing({ target: productsTable.sku });
		process.stdout.write("Migrations applied, catalog seeded.\n");
	} finally {
		await pool.end();
	}
}

void runMigrations().catch((error: unknown) => {
	const message = error instanceof Error ? error.message : String(error);

	process.stderr.write(`Migration failed: ${message}\n`);
	process.exitCode = 1;
});
