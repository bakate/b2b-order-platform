# Architecture decisions

One short record per decision that is hard to reverse, surprising without context, and the result of a real trade-off. A new record takes the next number and a line below. Several records adapt the decisions of the [turborepo template](https://github.com/bakate/turborepo-template) this project grew from.

| # | Decision |
| :-- | :-- |
| 0001 | [The demo API sits behind Netlify's proxy, on plain HTTP](0001-demo-infrastructure-behind-netlify.md) |
| 0002 | [The API image is built on the EC2 instance](0002-build-the-api-image-on-ec2.md) |
| 0003 | [Each API module is split into domain, application, infrastructure and presentation](0003-hexagonal-modules.md) |
| 0004 | [Expected failures are typed `Result` values; exceptions are for bugs](0004-expected-failures-as-results.md) |
| 0005 | [API files import each other through the `#src/*` subpath import](0005-src-subpath-imports.md) |
| 0006 | [Persistence is chosen with `PERSISTENCE`, and the schema changes only through migrations](0006-explicit-persistence-and-migrations.md) |
| 0007 | [Secrets come from the environment; settings have defaults in code](0007-secrets-and-settings.md) |
| 0008 | [Every error is an RFC 9457 problem with a stable `type`](0008-problem-details.md) |
| 0009 | [Customers are authenticated by server-side sessions in an HttpOnly cookie](0009-server-side-sessions.md) |
| 0010 | [An order never changes after it is submitted, so it has no version](0010-orders-are-immutable.md) |
| 0011 | [Tests are behaviour scenarios through a public seam](0011-behaviour-scenarios.md) |
