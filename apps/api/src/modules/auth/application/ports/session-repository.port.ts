export type SessionRecord = {
	readonly id: string;
	readonly customerId: string;
	readonly tokenHash: string;
	readonly expiresAt: Date;
	readonly createdAt: Date;
};

export type SessionRepository = {
	save(params: { readonly session: SessionRecord }): Promise<void>;
	findByTokenHash(params: {
		readonly tokenHash: string;
	}): Promise<SessionRecord | null>;
	deleteByTokenHash(params: { readonly tokenHash: string }): Promise<void>;
};

export const SESSION_REPOSITORY = Symbol("SESSION_REPOSITORY");
