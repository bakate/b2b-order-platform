export type Clock = {
	readonly now: () => Date;
};

export const CLOCK = Symbol("CLOCK");
