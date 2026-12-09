import { Inject, Injectable } from "@nestjs/common";
import type { Pool } from "pg";
import type {
	SessionRecord,
	SessionRepository,
} from "#src/modules/auth/application/ports/session-repository.port";
import { DATABASE_POOL } from "#src/shared/infrastructure/database/database-pool.provider";

type SessionRow = {
	readonly id: string;
	readonly customer_id: string;
	readonly token_hash: string;
	readonly expires_at: Date;
	readonly created_at: Date;
};

@Injectable()
export class PostgresSessionRepository implements SessionRepository {
	constructor(@Inject(DATABASE_POOL) private readonly pool: Pool) {}

	async save({ session }: { readonly session: SessionRecord }): Promise<void> {
		await this.pool.query(
			`
				insert into auth_sessions (id, customer_id, token_hash, expires_at, created_at)
				values ($1, $2, $3, $4, $5)
			`,
			[
				session.id,
				session.customerId,
				session.tokenHash,
				session.expiresAt,
				session.createdAt,
			],
		);
	}

	async findByTokenHash({
		tokenHash,
	}: {
		readonly tokenHash: string;
	}): Promise<SessionRecord | null> {
		const result = await this.pool.query<SessionRow>(
			`
				select id, customer_id, token_hash, expires_at, created_at
				from auth_sessions
				where token_hash = $1
			`,
			[tokenHash],
		);
		const row = result.rows[0];

		if (row === undefined) {
			return null;
		}

		return {
			id: row.id,
			customerId: row.customer_id,
			tokenHash: row.token_hash,
			expiresAt: row.expires_at,
			createdAt: row.created_at,
		};
	}

	async deleteByTokenHash({
		tokenHash,
	}: {
		readonly tokenHash: string;
	}): Promise<void> {
		await this.pool.query("delete from auth_sessions where token_hash = $1", [
			tokenHash,
		]);
	}
}
