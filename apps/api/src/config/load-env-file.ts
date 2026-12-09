import { existsSync } from "node:fs";
import { resolve } from "node:path";

export function loadEnvFile(): void {
	const envFile = resolve(__dirname, "../../.env");

	if (existsSync(envFile)) {
		process.loadEnvFile(envFile);
	}
}
