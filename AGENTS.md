## Project Overview

`b2b-order-platform` is a Turborepo monorepo for a B2B ordering platform.

Companies can order products for their employees, such as coffee or office supplies.

Main applications:

- `apps/web`: React + Vite frontend deployed on Netlify
- `apps/api`: NestJS API running on port `3000`
- `terraform`: AWS demo infrastructure managed with Terraform

Package manager:

```json
{
	"packageManager": "pnpm@11.10.0"
}
```

The repository uses pnpm workspaces and catalogs defined in `pnpm-workspace.yaml`.

## Main Constraints

This infrastructure is for a temporary technical demo.

Priorities:

1. Simplicity
2. Low cost
3. Fast deployment
4. Easy teardown with Terraform

Do not introduce production-grade infrastructure unless explicitly requested.

Avoid proposing the following by default:

- ECS/Fargate
- Application Load Balancer
- Route 53
- Custom domains
- ACM
- Kubernetes
- Additional microservices

## Current Architecture

```text
React/Vite on Netlify
→ relative requests to /api/*
→ Netlify server-side proxy
→ HTTP to EC2 Elastic IP
→ Caddy on port 80
→ NestJS container on port 3000
→ private PostgreSQL RDS
```

The browser never calls the EC2 HTTP endpoint directly.

Netlify receives HTTPS requests from the browser and proxies them server-side to EC2 over HTTP.

This intentionally avoids, for the demo:

- a custom domain
- HTTPS on EC2
- AWS certificates
- mixed-content issues
- cross-origin browser requests

## Frontend Routing

### Netlify

Configuration file:

```text
apps/web/netlify.toml
```

Current Netlify settings:

```text
Package directory: apps/web
Publish directory: apps/web/dist
```

Expected proxy configuration:

```toml
[[redirects]]
	from = "/api/*"
	to = "http://<EC2_PUBLIC_IP>/api/:splat"
	status = 200
	force = true

[[redirects]]
	from = "/*"
	to = "/index.html"
	status = 200
```

The slash before `:splat` is required:

```toml
to = "http://<EC2_PUBLIC_IP>/api/:splat"
```

Frontend API calls must remain relative:

```ts
fetch('/api/health');
```

Do not introduce `VITE_API_URL` unless the deployment strategy changes.

### Local Vite Proxy

File:

```text
apps/web/vite.config.ts
```

Expected configuration:

```ts
server: {
	proxy: {
		'/api': 'http://localhost:3000',
	},
},
```

Routing behavior:

```text
Local:
  /api/health
  → http://localhost:3000/api/health

Production:
  /api/health
  → Netlify
  → EC2
  → NestJS /api/health
```

## NestJS API

The API:

- runs on port `3000`
- uses the global prefix `/api`
- exposes `GET /api/health`
- is built using `apps/api/Dockerfile`

Expected health response:

```json
{
	"status": "ok"
}
```

Useful local test:

```bash
curl -i http://localhost:3000/api/health
```

### Reference Modules

Follow the structure of these modules when adding a new one:

- `apps/api/src/modules/catalog`: minimal read-only module
- `apps/api/src/modules/orders`: full module with business rules, errors, PostgreSQL and cross-module dependencies
- `apps/api/src/modules/auth`: configuration values and sessions
- `apps/web/src/features/orders`: web feature with an XState machine, HTTP gateway and Zod model

Use cases are plain TypeScript. Wire them with `useFactory` in the Nest module.

Follow `CODING_STANDARDS.md`, use the terms of `GLOSSARY.md`, and respect the decisions in `docs/adr/` (index in `docs/adr/README.md`). `docs/security.md` lists the known security limits.

API conventions:

- An import that leaves its directory uses `#src/*` (`#src/shared/result`). Never write `../`. A new script that runs the sources must set the `development` condition.
- A use case takes its dependencies as one named object. It reads time and ids from the `Clock` and `IdGenerator` ports, never from `new Date()` or `randomUUID()`.
- Read the config through `AppConfigService` with `{ infer: true }`, never through `process.env`.
- Every error is an RFC 9457 problem (`ProblemDetailsException`). Each module maps its use case error codes to problems in one table (`order-problems.ts`, `auth-problems.ts`). A published `type` never changes.
- After an API contract change, run `pnpm generate:api` and commit the result.
- A repository port has a Drizzle and an in-memory adapter with the same semantics. After changing a `*.table.ts`, run `pnpm db:generate --name <change>` and commit the SQL in `apps/api/drizzle`.
- Check a change with `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` and `pnpm build`.

### Local Database

```bash
pnpm db:up
cp apps/api/.env.example apps/api/.env
pnpm db:migrate
pnpm dev
```

Without `apps/api/.env`, the API runs with `PERSISTENCE=memory` and needs no Docker.

## Terraform Infrastructure

Terraform currently provisions:

- one VPC
- one Internet Gateway
- one public subnet for EC2
- two private subnets across two availability zones for RDS
- one public route table
- one EC2 instance
- one Elastic IP
- one private PostgreSQL RDS instance
- EC2 and RDS Security Groups
- an EC2 IAM role
- SSM Session Manager access
- SSM parameters for database configuration

Useful outputs:

```text
api_public_ip
rds_endpoint
ssm_connect_command
```

Always read current values from Terraform instead of hardcoding them:

```bash
cd terraform

terraform output
terraform output -raw api_public_ip
terraform output -raw ssm_connect_command
```

## Security Groups

### EC2

EC2 exposes only:

```text
TCP 80 from 0.0.0.0/0
```

There is no SSH access on port `22`.

Administration is performed through SSM Session Manager.

Port `443` is intentionally not exposed.

### RDS

RDS accepts PostgreSQL traffic on port `5432` only from the EC2 Security Group.

RDS is not publicly accessible.

## EC2 Runtime

Connect using:

```bash
cd terraform

$(terraform output -raw ssm_connect_command)
```

Runtime files:

```text
/opt/app/Caddyfile
/opt/app/docker-compose.yml
/opt/app/render-env.sh            writes /opt/app/.env from SSM
/opt/app/.env                     PERSISTENCE and DATABASE_URL, root only (mode 600)
/opt/app/certs/rds-global-bundle.pem
```

### Caddy

Expected Caddy configuration:

```caddy
:80 {
	reverse_proxy api:3000
}
```

### Docker Compose

Expected runtime structure:

```yaml
services:
  caddy:
    image: caddy:2-alpine
    restart: unless-stopped
    ports:
      - '80:80'
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
    depends_on:
      - api

  api:
    image: bakate/b2b-order-platform-api:latest
    restart: unless-stopped
    expose:
      - '3000'
    env_file:
      - .env
    volumes:
      - ./certs:/etc/ssl/rds:ro
```

Without `/opt/app/.env`, `docker compose up` fails: run `/opt/app/render-env.sh` first.

Useful commands:

```bash
cd /opt/app

sudo docker compose ps
sudo docker compose logs --tail=100 api
sudo docker compose logs --tail=100 caddy
sudo docker compose up -d --force-recreate
```

Test from EC2:

```bash
curl -i http://localhost/api/health
```

Test from the local machine:

```bash
curl -i \
	"http://$(terraform output -raw api_public_ip)/api/health"
```

Test through Netlify:

```text
https://b2b-order-platform.netlify.app/api/health
```

## Docker Build Strategy

Dockerfile:

```text
apps/api/Dockerfile
```

The development machine uses Apple Silicon ARM64.

The EC2 instance uses AMD64.

Building `linux/amd64` locally through QEMU was unreliable. The current strategy is therefore to build the API image directly on EC2.

The repository is public. On a new instance, clone it once:

```bash
sudo git clone https://github.com/bakate/b2b-order-platform.git /opt/b2b-order-platform
```

Update and build on EC2:

```bash
cd /opt/b2b-order-platform

sudo git pull

sudo docker build \
	-f apps/api/Dockerfile \
	-t bakate/b2b-order-platform-api:latest \
	.
```

Deploy the new image, in this order:

```bash
sudo /opt/app/render-env.sh

cd /opt/app

sudo docker compose run --rm api node apps/api/dist/shared/infrastructure/database/migrate.js
sudo docker compose up -d --force-recreate
sudo docker compose logs --tail=100 api
```

The migration also seeds the catalog. Both steps are idempotent.

Do not assume that the remote EC2 working tree matches the local repository. Always inspect or update it first.

## EC2 Memory Constraint

The current EC2 instance has limited memory.

Docker builds previously caused SSM to become unavailable with:

```text
TargetNotConnected
```

`user_data` creates a 2 GiB swap file at `/swapfile` and registers it in `/etc/fstab`.

Check memory before heavy builds:

```bash
free -h
```

Expected swap:

```text
Swap: approximately 2.0 GiB
```


## RDS and SSM Parameters

Terraform creates:

```text
/b2b-order-platform/db/host
/b2b-order-platform/db/port
/b2b-order-platform/db/name
/b2b-order-platform/db/username
/b2b-order-platform/db/password
```

The password is stored as an SSM `SecureString`.

EC2 has IAM permission to read:

```text
parameter/b2b-order-platform/*
```

Do not pass unresolved SSM parameter paths directly to the container, such as:

```text
DB_HOST_SSM=/b2b-order-platform/db/host
```

That only passes the parameter name, not its value.

The flow:

```text
/opt/app/render-env.sh reads the SSM parameters (instance role)
→ writes /opt/app/.env (mode 600)
→ Docker Compose loads it with env_file
→ migrate.js applies the Drizzle migrations and seeds the catalog
→ NestJS connects to RDS
```

`.env` holds:

```text
PERSISTENCE=postgres
DATABASE_URL=postgres://<user>:<password>@<host>:<port>/<name>?sslmode=verify-full&sslrootcert=/etc/ssl/rds/rds-global-bundle.pem
```

RDS PostgreSQL requires TLS. `verify-full` checks the RDS certificate against the AWS CA bundle that `user_data` downloads and Compose mounts read-only. With `NODE_ENV=production` (set by the Dockerfile), the API refuses to start without `PERSISTENCE=postgres` and `DATABASE_URL`.

Rerun `render-env.sh` after a password change. The script is generated from `terraform/render_env.sh.tpl`.

Check from EC2, without printing the password:

```bash
sudo grep -c '^DATABASE_URL=postgres://' /opt/app/.env
sudo stat -c '%a %U' /opt/app/.env
```

## Terraform User Data

File:

```text
terraform/user_data.sh.tpl
```

It installs Docker, the AWS CLI and a persistent 2 GiB swap file. It downloads the RDS CA bundle and creates the runtime files under `/opt/app`, including `render-env.sh`. It does not render `.env`: the SSM parameters may not exist yet when the instance boots, and the script runs at each deployment.

It should remain minimal and must not:

- configure HTTPS
- retrieve the EC2 public hostname
- expose port `443`
- manage TLS volumes for Caddy (the read-only RDS CA bundle mount is the database client's, not HTTPS)
- inject unresolved `DB_*_SSM` paths
- inject unnecessary CORS configuration

Changing `user_data` in Terraform does not automatically replay it on the existing EC2 instance.

For an existing instance, the active runtime configuration remains the content of:

```text
/opt/app
```

## Terraform Commands

Format and validate:

```bash
cd terraform

terraform fmt -recursive
terraform validate
terraform plan
```

Provision or update:

```bash
terraform apply
```

Destroy:

```bash
terraform plan -destroy
terraform destroy
```

After destruction, remove or update the Netlify proxy referencing the old Elastic IP.

## Working Rules

Before modifying anything:

1. Inspect the relevant files.
2. Summarize the current state.
3. Explain the proposed change briefly.
4. Avoid unrelated refactors.
5. Work one step at a time.
6. Provide a verification command after each step.
7. Never assume the remote EC2 state matches the local repository.
8. Do not replace the current demo architecture with production infrastructure unless explicitly requested.
9. Do not modify files before reporting detected differences.

## Code Style

For TypeScript changes:

- prefer `type` over `interface`
- prefer descriptive names
- prefer `Array<Type>` over `Type[]`
- prefer function expressions over function declarations
- keep functions small and focused
- preserve the existing project conventions

Prettier preferences:

```json
{
	"semi": true,
	"useTabs": true,
	"singleQuote": true
}
```

## Initial Inspection

Before starting a task, inspect at least:

```text
terraform/
apps/api/Dockerfile
apps/api/src/main.ts
apps/web/netlify.toml
apps/web/vite.config.ts
```

Then report briefly:

- what matches this document
- any detected drift
- the smallest next change required

Do not modify files during this initial inspection.