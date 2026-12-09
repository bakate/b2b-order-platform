import type { Clock } from "#src/shared/application/ports/clock";

export type TestClock = Clock & {
	readonly setNow: (date: Date) => void;
};

export const createTestClock = ({ now }: { readonly now: Date }): TestClock => {
	let current = now;

	return {
		now: () => new Date(current),
		setNow: (date) => {
			current = date;
		},
	};
};
