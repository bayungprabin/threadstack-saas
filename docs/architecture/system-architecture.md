# System Architecture

## Status and scope

This document describes the architecture baseline for a shared-infrastructure, multi-tenant clothing commerce platform for Nepal. The commerce backend currently uses Medusa 2.20.0. Its first custom module implements tenant, membership, domain, and store-profile data, RLS for those custom tables, host-based Store API gating, and a tenant-profile-to-Store Module Link. Tenant-aware commerce mappings, vendor APIs, storefronts, and payments remain future work.

The first release supports one independent storefront per vendor, NPR, Nepal, and cash on delivery. eSewa and Khalti are planned as tenant-credentialed payment providers. A vendor is a tenant; this is not a marketplace or multi-vendor cart.

## Monorepo

| Workspace            | Responsibility                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `apps/storefront`    | Host-resolved public Next.js storefront, server rendering, storefront BFF routes, checkout UI, and theme rendering. |
| `apps/dashboard`     | Tenant-aware vendor portal for catalog, inventory, orders, customers, configuration, and page editing.              |
| `apps/admin`         | Platform-only operations console for tenant lifecycle, compliance, domains, support, and platform reporting.        |
| `apps/commerce-backend` | Medusa v2 application, custom SaaS modules, workflows, API routes, providers, subscribers, migrations, and jobs. |
| `packages/contracts` | Strict Zod schemas and inferred TypeScript contracts shared across applications.                                    |
| `packages/tenant`    | Tenant context types, host validation, authorization policy helpers, and test fixtures.                             |
| `packages/theme`     | Versioned page schema, block registry, renderer contracts, and theme-token validation.                              |
| `packages/ui`        | Shared shadcn/ui-based components and Tailwind primitives.                                                          |
| `packages/config`    | Shared TypeScript, ESLint, Tailwind, and test configuration.                                                        |

Turborepo coordinates builds, tests, linting, and caching. pnpm workspaces own dependency resolution. PostgreSQL, Redis, and S3-compatible storage are shared infrastructure, never tenant-specific services in the initial architecture.

## Runtime topology

```mermaid
flowchart LR
  Browser[Shopper or vendor browser] --> Edge[Next.js host middleware]
  Edge --> Storefront[apps/storefront]
  Edge --> Dashboard[apps/dashboard]
  Storefront --> BFF[Same-host BFF routes]
  Dashboard --> SaaSAPI[Medusa custom admin routes]
  BFF --> Medusa[apps/medusa]
  SaaSAPI --> Medusa
  Medusa --> PG[(PostgreSQL)]
  Medusa --> Redis[(Redis)]
  Storefront --> S3[(S3-compatible assets)]
  Medusa --> S3
  Medusa --> Providers[COD / future eSewa and Khalti]
```

The storefront and dashboard never use a client-supplied tenant ID as authority. Their server-side routes resolve tenant context from the request host and authenticated membership. Browser traffic for commerce mutations goes through same-host BFF routes so the host remains the source of truth.

## Medusa integration

Medusa is the commerce engine, not the SaaS control plane. It owns products, variants, prices, carts, orders, payment collections, inventory, stock locations, regions, sales channels, promotions, fulfillment, and returns. SaaS modules own tenants, domains, memberships, tenant/customer ownership, payment credential references, themes, pages, assets, and audit records.

Medusa v2 modules are isolated. Cross-module functionality must use module links and Query, then coordinate writes through workflows. Custom tenant provisioning is a compensating workflow that creates the tenant record and its Medusa Store, sales channel, stock location, NPR region, publishable API key, and ownership mappings. It must compensate created resources if a later step fails.

```mermaid
sequenceDiagram
  participant P as Platform admin
  participant W as Provision tenant workflow
  participant S as SaaS Tenant module
  participant M as Medusa modules
  P->>W: Create approved vendor
  W->>S: Create tenant and domain reservation
  W->>M: Create Store, sales channel, location, region, API key
  W->>S: Persist immutable resource mappings
  W->>M: Link location and sales channel
  W-->>P: Activate tenant only after all checks succeed
  Note over W,M: Failure triggers compensating deletes or a recoverable provisioning state
```

## Commerce representation

Each tenant maps to exactly one Medusa Store and one public web sales channel in the first release. It also receives a dedicated stock location and region, even though all initial regions use Nepal/NPR. Dedicated regions make provider and shipping configuration safely tenant-specific. The custom mapping is authoritative; Medusa's Store Module alone is not.

- Products are explicitly linked to one tenant and must be available only on that tenant's sales channel.
- Carts and orders must resolve to the tenant's sales channel and region. Checkout workflows validate product, cart, stock location, region, payment, and tenant ownership together.
- A tenant-local customer maps to exactly one tenant and one Medusa customer. Shopper accounts do not cross vendor boundaries.
- Vendor staff members have explicit tenant memberships and roles. They do not receive Medusa Admin access.

Medusa sales channels scope standard storefront catalog, cart, order, and inventory behavior, but they are not an authorization system for custom API routes. All custom routes must apply tenant filters themselves.

## Reuse versus customization

Reuse Medusa's product, variant, pricing, cart, checkout, order, inventory, stock location, sales channel, region, promotion, payment collection, fulfillment, return, exchange, and system payment-provider capabilities. COD uses `pp_system` initially.

Custom code is limited to SaaS tenancy, vendor authorization, ownership enforcement, tenant provisioning, tenant-aware customer access, domain routing, page/theme functionality, and future eSewa/Khalti credential resolution. Do not fork or directly modify Medusa core modules. In v2, compose custom modules, workflows, workflow hooks where appropriate, API routes, subscribers, and module links.

## Operational boundaries

- Medusa Admin is platform-internal; exposing it to vendors is out of scope because its default views and authorization do not establish vendor isolation.
- Redis holds cache entries, rate limits, job coordination, and short-lived domain lookups. Cache keys are tenant-namespaced and invalidated on suspension/domain/theme publication.
- All tenant assets live under a tenant-specific S3 prefix; uploads are authorized by tenant context and MIME/size policy.
- Background jobs and webhooks must load ownership from persisted mappings or signed provider metadata, never from request headers.

## References

- [Medusa Store Module](https://docs.medusajs.com/resources/commerce-modules/store)
- [Medusa Sales Channel Module](https://docs.medusajs.com/resources/commerce-modules/sales-channel)
- [Medusa module isolation](https://docs.medusajs.com/learn/fundamentals/modules/isolation)
- [Medusa module links](https://docs.medusajs.com/learn/fundamentals/module-links)
