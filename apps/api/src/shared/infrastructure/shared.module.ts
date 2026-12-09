import { randomUUID } from "node:crypto";
import { Global, Module } from "@nestjs/common";

import { CLOCK, type Clock } from "#src/shared/application/ports/clock";
import {
	ID_GENERATOR,
	type IdGenerator,
} from "#src/shared/application/ports/id-generator";

const systemClock: Clock = { now: () => new Date() };
const randomUuidGenerator: IdGenerator = { generate: () => randomUUID() };

@Global()
@Module({
	providers: [
		{ provide: CLOCK, useValue: systemClock },
		{ provide: ID_GENERATOR, useValue: randomUuidGenerator },
	],
	exports: [CLOCK, ID_GENERATOR],
})
export class SharedModule {}
