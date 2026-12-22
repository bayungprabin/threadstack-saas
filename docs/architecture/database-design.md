# Database Design and Ownership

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

Core SaaS fields:

- `tenant`: opaque ID, immutable slug, lifecycle status, display name, timestamps, suspension metadata.
- `domain`: normalized hostname, domain type (`platform_subdomain` or `custom`), verification state, canonical redirect target, unique active hostname.
- `tenant_commerce_config`: `tenant_id` plus unique Medusa Store, sales channel, region, stock location, and publishable API-key IDs.
- `tenant_member`: tenant/user pair, role, status, invitation and revocation timestamps; unique `(tenant_id, user_id)`.
- `tenant_customer`: tenant/customer pair, customer auth reference, lifecycle state; unique `(tenant_id, customer_id)` and unique `customer_id` for v1's tenant-local identity decision.
- `payment_configuration`: provider code, encrypted credential envelope or external-secret reference, status, key version, webhook configuration reference. Never persist plaintext credentials.
- `theme_revision` and `page_revision`: schema version, validated JSON document, content hash, author, immutable publication metadata.
- `asset`: tenant ID, storage object key, media metadata, checksum, state. Object keys begin with `tenants/{tenant-id}/`.

## Medusa links and mapping constraints

Create custom module links where the installed Medusa version exposes the needed linkable models. At minimum, use links or mapping records for tenant-to-product and tenant-customer ownership. The mapping must enforce one tenant per product in v1. Do not rely on the absence of a link as proof that a record is public.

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

RLS protects custom SaaS tables only. At the start of each tenant-scoped transaction, the application sets a transaction-local tenant context. Policies permit rows whose `tenant_id` equals that setting; platform jobs use a narrowly scoped service role and must log their access.

Do not enable RLS on Medusa core tables initially. Medusa workflows, migrations, background jobs, and administrative operations are not designed around this application-specific session context. Core-data isolation is enforced by tenant mappings, scoped Query filters, workflow assertions, and integration tests. This decision is revisited only after validating the exact installed Medusa release with representative workflows.

## Retention and deletion

Tenant deletion is a staged closure, not a cascading delete. Suspend storefront access, revoke keys, retain orders/payment records for legally required periods, archive theme and asset metadata, then purge eligible data through audited jobs. Never use a cross-tenant bulk deletion query.
