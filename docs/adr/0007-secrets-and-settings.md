# Secrets come from the environment; settings have defaults in code

The configuration is one Zod schema validated at startup. Secrets (`DATABASE_URL`) have no default and come only from the environment: on EC2, from SSM parameters written to `/opt/app/.env`. Settings (`PORT`, `LOG_LEVEL`, `PERSISTENCE`, session lifetime, rate limits) have versioned defaults. A validation error names the variable but never echoes its value. Code reads the configuration through `AppConfigService` with `{ infer: true }`, never through `process.env`.
