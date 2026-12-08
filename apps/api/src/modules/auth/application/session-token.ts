import { createHash, randomBytes } from "node:crypto";

export const createSessionToken = (): string => randomBytes(32).toString("hex");

export const hashSessionToken = ({
	sessionToken,
}: {
	readonly sessionToken: string;
}): string => createHash("sha256").update(sessionToken).digest("hex");
