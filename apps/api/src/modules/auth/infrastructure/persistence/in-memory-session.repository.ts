import type {
	SessionRecord,
	SessionRepository,
} from "#src/modules/auth/application/ports/session-repository.port";

export class InMemorySessionRepository implements SessionRepository {
	private readonly sessionsByTokenHash = new Map<string, SessionRecord>();

	async save({ session }: { readonly session: SessionRecord }): Promise<void> {
		this.sessionsByTokenHash.set(session.tokenHash, session);
	}

	async findByTokenHash({
		tokenHash,
	}: {
		readonly tokenHash: string;
	}): Promise<SessionRecord | null> {
		return this.sessionsByTokenHash.get(tokenHash) ?? null;
	}

	async deleteByTokenHash({
		tokenHash,
	}: {
		readonly tokenHash: string;
	}): Promise<void> {
		this.sessionsByTokenHash.delete(tokenHash);
	}
}
