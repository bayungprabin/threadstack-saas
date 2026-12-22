# Tenant module

The Medusa v2 tenant module owns platform tenant data. It is registered by the commerce backend and does not modify Medusa core modules.

## Data model

| Model | Purpose | Constraints |
| --- | --- | --- |
| `Tenant` | Vendor account with slug, display name, status, and suspension metadata | Unique live slug; status is `pending`, `active`, `suspended`, or `closed` |
| `TenantMember` | Opaque principal membership and vendor role | Unique live `(tenant_id, principal_id)`; roles are `owner`, `admin`, `manager`, `editor`, and `support` |
| `TenantDomain` | Platform subdomain or custom hostname and verification state | Unique live hostname; active host resolution requires verified status |
| `StoreProfile` | Store display name, description, logo URL, support email, and support phone | One live profile per tenant |

Medusa DML models define the tables and database constraints. The tenant module migration also enables and forces PostgreSQL row-level security on these four tables.

## Service operations

`TenantModuleService` provides tenant creation, retrieval, listing, updates, activation, suspension, and closure. Closed tenants are terminal. It also provides membership add, revoke, verification, domain and profile creation, tenant-scoped profile retrieval, and hostname resolution.

Membership removal changes the existing row to `revoked` and records `revoked_at`; re-adding the same principal reactivates that row. Database uniqueness constraints remain the final guard against concurrent duplicate writes.

Tenant lifecycle and administrative list operations set platform RLS context inside a Medusa transaction. Tenant-scoped operations set the tenant ID in transaction-local PostgreSQL settings. Store requests resolve the hostname from the HTTP `Host` header, then proceed only for an active tenant with an active, verified domain. Unknown, unverified, inactive, suspended, and closed storefront hosts return the same not-found response.

## Store profile link

The `tenant-store-profile` Module Link relates a tenant-owned store profile to a Medusa Store without reading or writing another module's internal tables. The `link-tenant-store-profile` workflow validates the profile and Store endpoints before creating the link.

## Database and security requirements

Apply migrations with `pnpm --filter @threadstack/commerce-backend exec medusa db:migrate`. This applies pending Medusa migrations and synchronizes Module Links; do not use database reset commands for this module.

The PostgreSQL application role must not be a superuser or have `BYPASSRLS`. PostgreSQL superusers bypass row-level security, including `FORCE ROW LEVEL SECURITY`. Platform access is enabled only by trusted server-side service operations. Never set tenant context from a client-supplied tenant ID.

Custom domain creation records a pending verification state. DNS/TLS verification and domain activation flows are not part of this phase. The module does not add vendor authentication, tenant API routes, storefronts, page-builder support, payment integrations, or tenant ownership mappings for Medusa commerce records.

## Tests

Run the tenant service tests, typecheck, and lint with:

```sh
pnpm --filter @threadstack/commerce-backend test
pnpm --filter @threadstack/commerce-backend typecheck
pnpm --filter @threadstack/commerce-backend lint
```
