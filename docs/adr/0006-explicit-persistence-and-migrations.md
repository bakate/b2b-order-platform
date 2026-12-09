# Persistence is chosen with `PERSISTENCE`, and the schema changes only through migrations

`PERSISTENCE` is `memory` or `postgres`. It defaults to `memory`, so a clone runs without Docker. Startup fails in production unless it is `postgres` with a `DATABASE_URL`, so a missing variable can never start a server that forgets every order. Every port has a Drizzle adapter and an in-memory adapter with the same semantics, and each module picks one in its Nest module.

The schema is declared in `*.table.ts` files and changes only through SQL migrations that drizzle-kit generates and the repository versions. It replaced a `create table if not exists` run at boot, which could never alter an existing table. `db:migrate` also seeds the catalog from `catalogSeed`, the same list the in-memory adapter serves, so both modes offer the same products. It runs as a separate command, not at boot, so a failed migration never leaves the API half-started.
