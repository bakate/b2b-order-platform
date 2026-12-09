# Each API module is split into domain, application, infrastructure and presentation

A module creates only the layers it needs. `domain` holds the business rules, `application` the use cases and ports, and neither imports NestJS. `infrastructure` implements the ports, and `presentation` is the HTTP layer. Dependencies point inward. Use cases are plain classes wired with `useFactory`, so they run in a test without Nest. Modules reference each other through ports: Orders reads products through Catalog's `ProductRepository`, never its tables.
