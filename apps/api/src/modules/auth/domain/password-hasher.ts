import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify<string, string, number, Buffer>(scrypt);
const hashSeparator = ":";
const keyLength = 64;

export const hashPassword = async ({
	password,
}: {
	readonly password: string;
}): Promise<string> => {
	const salt = randomBytes(16).toString("hex");
	const derivedKey = await scryptAsync(password, salt, keyLength);

	return [salt, derivedKey.toString("hex")].join(hashSeparator);
};

export const verifyPassword = async ({
	password,
	passwordHash,
}: {
	readonly password: string;
	readonly passwordHash: string;
}): Promise<boolean> => {
	const [salt, storedHash] = passwordHash.split(hashSeparator);

	if (salt === undefined || storedHash === undefined) {
		return false;
	}

	const storedKey = Buffer.from(storedHash, "hex");

	if (storedKey.length !== keyLength) {
		return false;
	}

	const derivedKey = await scryptAsync(password, salt, keyLength);

	return timingSafeEqual(storedKey, derivedKey);
};
