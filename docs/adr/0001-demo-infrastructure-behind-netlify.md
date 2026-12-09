# The demo API sits behind Netlify's proxy, on plain HTTP

The platform is a temporary demo that must stay cheap and tear down with one `terraform destroy`. The browser calls only Netlify over HTTPS; Netlify forwards `/api/*` server-side to Caddy on the EC2 Elastic IP over HTTP. That removes a custom domain, ACM, an ALB and CORS. The cost is that the hop from Netlify to EC2, session cookie included, is unencrypted (see `docs/security.md`). A real deployment terminates TLS on the API host first.

## Considered options

- ALB + ACM + Route 53: production-grade, but a domain and a monthly bill for a demo.
- Caddy with automatic HTTPS on EC2: needs a domain name pointing at the instance.
