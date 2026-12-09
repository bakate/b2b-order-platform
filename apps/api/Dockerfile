FROM node:22-bookworm-slim AS base

RUN corepack enable \
	&& corepack prepare pnpm@11.10.0 --activate

WORKDIR /app

ENV HUSKY=0

FROM base AS dependencies

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json

RUN pnpm install \
	--frozen-lockfile \
	--filter api... \
	--prod \
	--ignore-scripts

FROM base AS builder

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json

RUN pnpm install \
	--frozen-lockfile \
	--filter api...

COPY apps/api apps/api
COPY packages packages
COPY tooling tooling

RUN pnpm --filter api build

FROM node:22-bookworm-slim AS runner

ENV NODE_ENV=production
ENV PORT=3000

WORKDIR /app

COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=dependencies /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json
COPY --from=builder /app/apps/api/drizzle ./apps/api/drizzle

EXPOSE 3000

# Applies the migrations and seeds the catalog (both idempotent), then replaces the shell
# with the API so that it receives SIGTERM directly.
CMD ["sh", "-c", "node apps/api/dist/shared/infrastructure/database/migrate.js && exec node apps/api/dist/main.js"]
