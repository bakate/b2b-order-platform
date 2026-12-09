# Tests are behaviour scenarios through a public seam

A test observes a use case, the HTTP contract or the screen, and never a private structure, so a refactor does not break it. It is named `Given …, when …, then …` in the words of `GLOSSARY.md`. Wiring and fixtures live behind a `createSystemUnderTest` helper. Time comes from an injected `Clock`. The e2e suite runs in memory by default and against PostgreSQL when `TEST_DATABASE_URL` is set, which CI does; it never reads `DATABASE_URL`, so it cannot truncate development data. A new scenario is checked once by breaking the code it covers.
