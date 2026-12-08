import type { SessionRepository } from "../ports/session-repository.port";
import { hashSessionToken } from "../session-token";

type SignOutCommand = {
	readonly sessionToken: string;
};

export class SignOutUseCase {
	constructor(private readonly sessionRepository: SessionRepository) {}

	async execute({ sessionToken }: SignOutCommand): Promise<void> {
		await this.sessionRepository.deleteByTokenHash({
			tokenHash: hashSessionToken({ sessionToken }),
		});
	}
}
