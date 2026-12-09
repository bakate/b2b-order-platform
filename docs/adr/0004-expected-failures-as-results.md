# Expected failures are typed `Result` values; exceptions are for bugs

An empty order, an unknown product or a duplicate email is part of the domain, not an accident. Use cases and entities return `Result<Value, Error>` whose error carries a `code` from a closed union, so the compiler lists every case a caller must handle. `throw` is kept for programmer errors and for invalid configuration at startup.
