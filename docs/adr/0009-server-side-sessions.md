# Customers are authenticated by server-side sessions in an HttpOnly cookie

Signing in creates a random token. The browser keeps it in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` in production), and the database stores only its SHA-256 hash and expiry. We chose this over a JWT because signing out or expiring a session takes effect at once, and because the Netlify proxy keeps the API same-origin, so the cookie needs no CORS. Passwords are hashed with scrypt and a per-customer salt.
