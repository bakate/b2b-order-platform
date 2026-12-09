# Security

The platform is a temporary demo. It stores customer accounts (company name, email, password hash), sessions and orders. It has one secret, `DATABASE_URL`, and makes no outbound request. Its attack surface is the auth, catalog and orders endpoints, the health check, the API documentation and the static frontend on Netlify. This note maps each risk of the [OWASP Top 10 (2025)](https://owasp.org/Top10/2025/) to what the platform does about it.

## OWASP Top 10 (2025)

| Risk | Status | Measure |
| :-- | :-- | :-- |
| A01 Broken Access Control | Covered | Every orders endpoint resolves the customer from the session cookie, and an order is read and written only for that customer. The catalog is read-only. The API makes no outbound request, so it cannot be used for SSRF. CORS is off unless `CORS_ORIGIN` names one origin; the Netlify proxy keeps the browser same-origin (ADR 0001). |
| A02 Security Misconfiguration | Covered | Helmet sends its default security headers; only `/api/docs` gets a looser Content Security Policy, for Scalar's CDN scripts. The configuration is validated at startup, and production refuses in-memory persistence (ADR 0006, ADR 0007). EC2 exposes port 80 only and is administered through SSM, without SSH; RDS accepts connections only from the EC2 security group. |
| A03 Software Supply Chain Failures | Partly covered | `pnpm install --frozen-lockfile` in CI and in the Docker build, a CI token limited to `contents: read`, and builds limited to an allow-list of packages (`allowBuilds`). |
| A04 Cryptographic Failures | Partly covered | Passwords are hashed with scrypt and a random salt, and compared in constant time. Session tokens are 32 random bytes; only their SHA-256 hash is stored (ADR 0009). The API connects to RDS over TLS and verifies its certificate against the AWS CA bundle (`sslmode=verify-full`). On EC2, the database password lives in the SSM `SecureString` and in `/opt/app/.env`, which only root can read. The browser reaches Netlify over HTTPS, but **Netlify forwards to EC2 over plain HTTP** (ADR 0001). |
| A05 Injection | Covered | Every query goes through Drizzle, which sends parameters separately from SQL. Input is parsed by Zod at the boundary. The caller's `X-Request-Id` is reused only when it is 1 to 128 characters of `[A-Za-z0-9._-]`, so it cannot inject into the logs. |
| A06 Insecure Design | Covered | Prices come from the catalog, never from the request. Invariants live in the domain, and expected failures are typed `Result` values with stable problem types (ADR 0004, ADR 0008). Order totals are bounded to fit PostgreSQL integers. A global rate limit applies (`API_RATE_LIMIT_*`). |
| A07 Authentication Failures | Partly covered | Passwords have a minimum length, sessions expire after `AUTH_SESSION_TTL_DAYS`, and sign-out deletes the session on the server, so a replayed cookie is refused. The cookie is `HttpOnly`, `SameSite=Lax`, and `Secure` in production. There is no lockout or per-account limit on sign-in attempts. |
| A08 Software or Data Integrity Failures | Covered | JSON is parsed then validated before use. CI checks the generated OpenAPI document and frontend types against the code (`check:api-contract`). Migrations are committed SQL, reviewed like code. |
| A09 Security Logging and Alerting Failures | Partly covered | Structured pino JSON logs with a request id, returned in `X-Request-Id`. Only the method, URL and status of a request are logged: headers, cookies and bodies stay out. A server error is logged with its stack. No alerting. |
| A10 Mishandling of Exceptional Conditions | Covered | A global filter turns every error into an RFC 9457 problem. An unexpected error becomes a generic 500 whose message and stack never reach the response, and a configuration error never echoes a secret (ADR 0008). |

## Known limits

- **Cleartext hop.** The session cookie and passwords travel unencrypted between Netlify and EC2. This is acceptable for a demo with test accounts, but not for real customers.
- **Rate limit behind two proxies.** Express does not trust `X-Forwarded-For` (`trust proxy` is unset), so `req.ip` is Caddy's address: every client shares one bucket of `API_RATE_LIMIT_LIMIT` requests per window, and one noisy client can throttle everyone.
- **Account enumeration.** Sign-up answers `409` for an email already used. Sign-in skips the password hash when the email is unknown, so its response time reveals whether an account exists.
- **Supply chain.** GitHub Actions are pinned to a major tag (`@v4`), not a commit SHA. The PostgreSQL image is pinned to a major tag (`postgres:18`). There is no dependency audit or Dependabot.
- **Public documentation.** The API documentation at `/api/docs` is public.
- **Process errors.** There is no handler for an error outside a request (an unhandled rejection): Node's default applies, and Docker's `restart: unless-stopped` restarts the container.
