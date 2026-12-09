import { eq } from "drizzle-orm";

import type {
	SessionRecord,
	SessionRepository,
} from "#src/modules/auth/application/ports/session-repository.port";
import type { Database } from "#src/shared/infrastructure/database/database.module";
import { authSessionsTable } from "./session.table";

export class DrizzleSessionRepository implements SessionRepository {
	constructor(private readonly database: Database) {}

	async save({ session }: { readonly session: SessionRecord }): Promise<void> {
		await this.database.insert(authSessionsTable).values(session);
	}

	async findByTokenHash({
		tokenHash,
	}: {
		readonly tokenHash: string;
	}): Promise<SessionRecord | null> {
		const [row] = await this.database
			.select()
			.from(authSessionsTable)
			.where(eq(authSessionsTable.tokenHash, tokenHash))
			.limit(1);

		return row ?? null;
	}

	async deleteByTokenHash({
		tokenHash,
	}: {
		readonly tokenHash: string;
	}): Promise<void> {
		await this.database
			.delete(authSessionsTable)
			.where(eq(authSessionsTable.tokenHash, tokenHash));
	}
}
