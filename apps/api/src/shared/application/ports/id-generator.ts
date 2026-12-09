export type IdGenerator = {
	readonly generate: () => string;
};

export const ID_GENERATOR = Symbol("ID_GENERATOR");
