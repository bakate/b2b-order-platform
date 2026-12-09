import type { SessionRepository } from "#src/modules/auth/application/ports/session-repository.port";
import { hashSessionToken } from "#src/modules/auth/application/session-token";

type SignOutCommand = {
	readonly sessionToken: string;
};

export class SignOutUseCase {
	constructor(
		private readonly dependencies: {
			readonly sessionRepository: SessionRepository;
		},
	) {}

	async execute({ sessionToken }: SignOutCommand): Promise<void> {
		await this.dependencies.sessionRepository.deleteByTokenHash({
			tokenHash: hashSessionToken({ sessionToken }),
		});
	}
}
