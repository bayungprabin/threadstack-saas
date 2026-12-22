# Threadstack SaaS

Multi-tenant, white-label clothing commerce platform for Nepal. This repository contains the initial monorepo foundation only; tenant, catalog, checkout, and theme business features are intentionally not implemented yet.

## Prerequisites

- Node.js 22.12 or newer (Node 22 LTS)
- pnpm 12 or newer
- Docker Desktop or Docker Engine with Compose

Medusa is pinned to `2.20.0`, which supports the repository's Node 22 runtime. Do not upgrade Medusa without first verifying its Node engine and APIs against the architecture documents.

## Install

```sh
pnpm install
cp apps/commerce-backend/.env.example apps/commerce-backend/.env
cp apps/storefront/.env.example apps/storefront/.env.local
cp apps/vendor-dashboard/.env.example apps/vendor-dashboard/.env.local
cp apps/platform-admin/.env.example apps/platform-admin/.env.local
pnpm infra:up
```

The local infrastructure exposes PostgreSQL at `localhost:5432` and Redis at `localhost:6379`. The development-only credentials in the example file match the Docker Compose configuration and must be changed outside local development.

## Development

Run applications independently:

```sh
pnpm dev:storefront        # http://localhost:3000
pnpm dev:vendor            # http://localhost:3001
pnpm dev:platform          # http://localhost:3002
pnpm dev:commerce          # http://localhost:9000
```

Run all development tasks with `pnpm dev`. Start infrastructure first for the commerce backend. The Medusa Admin is available from the backend once it starts; it remains platform-internal by architectural decision.

## Quality checks

```sh
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
```

## Workspace layout

- `apps/storefront`: public, host-resolved storefront.
- `apps/vendor-dashboard`: vendor-only operations portal.
- `apps/platform-admin`: platform-only administration portal.
- `apps/commerce-backend`: Medusa v2 application and future SaaS modules.
- `packages/*`: shared UI, types, schemas, API client, theme-engine boundary, and configurations.
- `infrastructure/docker`: local PostgreSQL and Redis.
- `docs/architecture`: approved architecture and security decisions.

See [system architecture](docs/architecture/system-architecture.md) before adding tenant-aware functionality.
