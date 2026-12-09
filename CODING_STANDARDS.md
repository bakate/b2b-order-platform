# Coding standards

Write code a reviewer reads once and trusts. These rules apply to every contribution, human or agent. `pnpm check` (Biome) and `pnpm typecheck` already enforce formatting, import order and lint rules, so this file does not repeat them. The style preferences are in `AGENTS.md`, under "Code Style".

## Language

- Code, identifiers, commits, ADRs and technical docs are in English.
- Domain concepts use the terms of `GLOSSARY.md`, with no synonyms: a **customer**, never a buyer or a user.

## Architecture

API modules (`apps/api/src/modules/<module>`) are split into `domain`, `application`, `infrastructure` and `presentation`, and create only the layers they need (ADR 0003):

- `domain`: business rules. No NestJS, no I/O.
- `application`: use cases and ports. No NestJS, no decorators.
- `infrastructure`: adapters that implement ports, one Drizzle and one in-memory adapter per repository port (ADR 0006).
- `presentation`: HTTP. Controllers stay thin: they parse input, call a use case and map its result to a response or a problem.

A dependency points inward only. A module reaches another module through its port, never through its tables or adapters. Import modules explicitly, with no barrel `index.ts`. An import that leaves its directory goes through `#src/*`, and an import of the same directory or below stays relative. Never write `../` (ADR 0005).

## Types and errors

- TypeScript is strict. No `any`, and no `as` cast to silence the compiler.
- Data shapes are `readonly`.
- An expected failure (an empty order, a duplicate email) is a typed `Result` failure, never an exception. `throw` is kept for programmer errors and for invalid configuration at startup (ADR 0004).
- Each error code maps to one problem in the module's problem table (`order-problems.ts`). A published problem `type` never changes (ADR 0008).

## Parse at the boundary, trust inside

Untrusted input (HTTP, environment, storage) is validated once, at the boundary, with a Zod schema, and the inferred type carries the guarantee inward. Absence is modelled in the schema and the type (`.optional()`, `| null`), so the compiler, not a runtime check, says when a value can be missing.

The API configuration is the Zod-validated `AppConfig`. Read it through `AppConfigService` with `{ infer: true }`, never through `process.env` (ADR 0007).

## Single source of truth

Every shared constant, list or type lives in one module and is imported everywhere else, tests included. Tests import the production values (`catalogSeed`, `minimumPasswordLength`, the route constants, the problem tables) instead of copying them.

## Lookup tables for value mapping

When code maps one value to another, write a typed lookup object and index it. Keep `if` and `switch` for genuinely different behaviour.

```ts
export const orderProblemByCreateOrderError = {
	EMPTY_ORDER: orderProblems.empty,
	INVALID_QUANTITY: orderProblems.invalidQuantity,
	MIXED_CURRENCIES: orderProblems.mixedCurrencies,
	PRODUCT_NOT_FOUND: orderProblems.productNotFound,
} as const satisfies Record<CreateOrderError["code"], OrderProblem>;
```

`satisfies Record<…>` makes the compiler flag the missing entry when a new code is added.

## Dependencies and parameters

- A use case takes its dependencies as one named object, and reads time and ids from the `Clock` and `IdGenerator` ports, never from `new Date()` or `randomUUID()`.
- A function that takes three or more parameters takes one object instead.

```ts
new CreateOrderUseCase({ productRepository, orderRepository, clock, idGenerator });
```

## Named intent and honest complexity

- Prefer `map` and `filter` over `reduce` for transformations. When a comparator or a chain encodes an idea, give it a name (`mostRecentFirst`, `byProductName`).
- Know the Big O of every loop. A search inside a loop (`find`, `includes`) makes it quadratic: build a `Map` or a `Set` before the loop.

## YAGNI

Build what the current issue asks for. Options, parameters and abstractions arrive with their second real caller. ADR 0010 shows one example.

## Comments only when essential

A comment stays only for a why the code cannot show: a security or privacy guarantee, a workaround, or an external constraint (a protocol, an RFC, a provider limit). Everything else is removed: a precise name already documents the code, and Git keeps the history.

## Tests

- A test is a behaviour scenario observed through a public seam: a use case, the HTTP contract or the screen. It never asserts private structure (ADR 0011).
- Its name reads `Given …, when …, then …` in the terms of `GLOSSARY.md`.
- Wiring and fixtures live behind a `createSystemUnderTest` helper. The body reads as Given, one When, then Then.
- Each scenario goes red when the behaviour it names breaks. Check it once by breaking the code.
- `pnpm test` runs the unit scenarios. `pnpm test:e2e` runs the HTTP scenarios, in memory, or against PostgreSQL when `TEST_DATABASE_URL` is set.

## Commits and pull requests

- Commits follow [Conventional Commits](https://www.conventionalcommits.org/), and the subject starts in lower case (`feat(api): add …`). The `commit-msg` hook checks it.
- A pull request description is three lines at most. Each line states a change a user could notice or verify.
- A decision a newcomer would ask about is recorded as a short ADR in `docs/adr` and listed in `docs/adr/README.md`.
