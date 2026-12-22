# Database Design and Ownership

## Implemented tenant data

The Medusa 2.20.0 tenant module currently owns `tenant`, `tenant_member`, `tenant_domain`, and `store_profile`. It enforces unique live tenant slugs, membership pairs, hostnames, and one store profile per tenant. PostgreSQL RLS applies to these four tables. Other SaaS models and Medusa ownership mappings described below remain planned.

## Ownership rule

Every tenant-owned record has a server-derived tenant owner. Ownership is represented explicitly, not inferred only from names, URLs, or client input. PostgreSQL is shared, but data ownership is not.

| Data domain                                        | System of record                  | Tenant boundary                                             |
| -------------------------------------------------- | --------------------------------- | ----------------------------------------------------------- |
| Tenant, domain, memberships, plans, audit logs     | SaaS modules                      | Direct `tenant_id`                                          |
| Theme, page, revision, navigation, asset metadata  | Theme modules                     | Direct `tenant_id`                                          |
| Products, variants, prices, collections, inventory | Medusa                            | Tenant ownership mapping plus sales-channel validation      |
| Carts, orders, payment collections, fulfillments   | Medusa                            | Sales channel/region mapping plus workflow checks           |
| Customers and auth identity                        | Medusa + SaaS module              | `tenant_customer` mapping; one customer identity per tenant |
| Provider credentials                               | SaaS payment configuration module | Direct `tenant_id`, encrypted secret reference              |

## SaaS-owned models

```mermaid
erDiagram
  TENANT ||--o{ DOMAIN : owns
  TENANT ||--o{ TENANT_MEMBER : grants
  TENANT ||--|| TENANT_COMMERCE_CONFIG : maps
  TENANT ||--o{ TENANT_CUSTOMER : owns
  TENANT ||--o{ THEME : owns
  THEME ||--o{ THEME_REVISION : versions
  TENANT ||--o{ PAGE : owns
  PAGE ||--o{ PAGE_REVISION : versions
  TENANT ||--o{ ASSET : owns
  TENANT ||--o{ PAYMENT_CONFIGURATION : configures
  TENANT ||--o{ AUDIT_LOG : records

  TENANT_COMMERCE_CONFIG }o--|| MEDUSA_STORE : maps
  TENANT_COMMERCE_CONFIG }o--|| SALES_CHANNEL : maps
  TENANT_COMMERCE_CONFIG }o--|| REGION : maps
  TENANT_COMMERCE_CONFIG }o--|| STOCK_LOCATION : maps
  TENANT_CUSTOMER }o--|| CUSTOMER : maps
```

Planned and implemented SaaS fields:

- `tenant`: opaque ID, immutable-through-service slug, lifecycle status, display name, timestamps, suspension metadata.
- `domain`: normalized hostname, domain type (`platform_subdomain` or `custom`), verification state, canonical redirect target, unique live hostname.
- `tenant_commerce_config`: `tenant_id` plus unique Medusa Store, sales channel, region, stock location, and publishable API-key IDs. This model is not implemented yet.
- `tenant_member`: tenant and opaque principal pair, role, status, invitation and revocation timestamps; unique `(tenant_id, principal_id)`.
- `store_profile`: tenant display name, description, logo URL, support email, and support phone; one live profile per tenant.
- `tenant_customer`: tenant/customer pair, customer auth reference, lifecycle state; unique `(tenant_id, customer_id)` and unique `customer_id` for v1's tenant-local identity decision.
- `payment_configuration`: provider code, encrypted credential envelope or external-secret reference, status, key version, webhook configuration reference. Never persist plaintext credentials.
- `theme_revision` and `page_revision`: schema version, validated JSON document, content hash, author, immutable publication metadata.
- `asset`: tenant ID, storage object key, media metadata, checksum, state. Object keys begin with `tenants/{tenant-id}/`.

## Medusa links and mapping constraints

The implemented Module Link relates a tenant store profile to a Medusa Store. Tenant-to-product and tenant-customer ownership links are planned; the mapping must enforce one tenant per product in v1. Do not rely on the absence of a link as proof that a record is public.

The database must enforce:

- unique normalized active domain hostname;
- one active commerce configuration per tenant;
- one tenant owner per product, inventory item, and customer in the initial model;
- tenant-scoped unique slugs/handles for pages and theme names;
- foreign keys between SaaS-owned records within the SaaS schema/module;
- indexes beginning with `tenant_id` for all tenant-scoped lookup paths;
- immutable published revision records and one published revision pointer per page/theme.

Module-link tables are owned by Medusa's link system. They store identifiers and may not create database foreign keys; workflows must therefore validate both endpoints before linking and compensate link writes on failure.

## Row-level security strategy

RLS currently protects the four custom tenant tables only. At the start of each service transaction, the application sets transaction-local `app.platform_access`, `app.tenant_id`, and `app.request_host` settings. Tenant policies permit rows for the current tenant; a separate read policy allows lookup of the active, verified domain matching the request host. Platform access is enabled only by trusted server-side service methods. The application database role must not be a superuser or have `BYPASSRLS`.

Do not enable RLS on Medusa core tables initially. Medusa workflows, migrations, background jobs, and administrative operations are not designed around this application-specific session context. Core-data isolation is enforced by tenant mappings, scoped Query filters, workflow assertions, and integration tests. This decision is revisited only after validating the exact installed Medusa release with representative workflows.

## Retention and deletion

Tenant deletion is a staged closure, not a cascading delete. Suspend storefront access, revoke keys, retain orders/payment records for legally required periods, archive theme and asset metadata, then purge eligible data through audited jobs. Never use a cross-tenant bulk deletion query.
