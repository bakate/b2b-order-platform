# API files import each other through the `#src/*` subpath import

`tsc` compiles the API to CommonJS without rewriting import specifiers, so a `tsconfig` `paths` alias would type-check and then fail in `node dist`. Instead, `apps/api/package.json#imports` maps `#src/*` to `./src/*.ts` under the `development` condition and to `./dist/*.js` by default. `tsc` (`customConditions`), `tsx`, Vitest and drizzle-kit set the condition; `node dist` does not. A new tool that runs the sources without the condition silently loads a stale `dist/`.
