import type { IdGenerator } from "#src/shared/application/ports/id-generator";

export const createSequentialIdGenerator = (): IdGenerator => {
	let nextId = 0;

	return {
		generate: () => {
			nextId += 1;

			return `00000000-0000-4000-8000-${String(nextId).padStart(12, "0")}`;
		},
	};
};
