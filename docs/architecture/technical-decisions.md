# Technical Decisions and Risks

## Decisions

| Decision                                                  | Rationale                                                                    | Consequence                                                                     |
| --------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Shared PostgreSQL with tenant-aware isolation             | Fits a modular-monolith SaaS and controls operational cost.                  | All tenant-owned records need explicit ownership and tests.                     |
| Custom tenant control plane plus Medusa commerce          | Medusa is strong at commerce but does not provide complete tenant isolation. | SaaS modules own tenancy, domains, memberships, pages, and credentials.         |
| One tenant per Medusa Store/sales channel/region/location | Separates storefront catalog, inventory, fulfillment, and configuration.     | Provisioning is workflow-driven and requires resource mappings.                 |
| Custom vendor portal                                      | Vendor-safe authorization cannot be assumed from Medusa Admin.               | Build tenant-aware routes and UI instead of giving vendor Admin access.         |
| Tenant-local shopper identities                           | Meets strict customer isolation.                                             | A shopper uses distinct accounts per vendor in v1.                              |
| Hybrid RLS                                                | Adds defense in depth without risking Medusa internals.                      | RLS covers custom tables only; workflows protect core Medusa data.              |
| Schema-driven page builder                                | Enables visual customization safely.                                         | No arbitrary JS or arbitrary CSS in v1.                                         |
| Vendor-owned payment credentials                          | Vendors are merchants of record.                                             | Providers need encrypted runtime tenant-credential lookup and audited webhooks. |

## Medusa constraints to respect

Medusa's Store Module can create multiple stores but explicitly does not provide native multi-tenancy. Its core Admin APIs are therefore unsuitable as a vendor boundary without custom authorization. Sales channels scope standard commerce behavior, including catalog availability, carts, orders, and inventory, but custom API routes need their own filters. Product availability in a sales channel must be enforced in cart/checkout workflows; visibility alone is not a purchase authorization rule.

Medusa v2 module isolation prohibits direct cross-module model/service access. Use module links for relations, Query for cross-module reads, and workflows for multi-module writes. Do not assume service-extension patterns from Medusa v1 are available in v2.

Payment providers are registered application-wide while enabled per region. Vendor credentials must not be static environment configuration if each vendor supplies credentials; resolve them from encrypted tenant configuration only after cart/order ownership is proven.

## Medusa version and remaining verification

The installed Medusa framework, CLI, and commerce packages are pinned to 2.20.0. The tenant module uses the verified module, DML, service factory, migration, middleware, Module Link, and workflow APIs for that version. Verify the remaining APIs against the installed types and documentation before implementing:

- Store creation and Store linkable models;
- sales-channel, stock-location, region, API-key, product, customer, cart, and order link/query behavior;
- core provisioning, cart, order, and payment workflows;
- module-link migration commands and generated link schema;
- payment-provider abstractions and webhook interfaces.

Do not upgrade major dependencies without explicit approval. The architecture references current Medusa v2 documentation but does not claim compatibility with an uninstalled release.

## Risks and mitigations

| Risk                                      | Mitigation                                                                                                        |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Cross-tenant data disclosure              | Host-derived context, explicit mappings, scoped workflows, RLS for SaaS tables, and two-tenant integration tests. |
| Unsafe vendor access through Medusa Admin | Keep Admin platform-only; expose custom vendor APIs and dashboard.                                                |
| Provider configuration leakage            | Encrypted credentials, least-privilege secret access, redacted logs, signature verification, idempotency.         |
| Inconsistent provisioning                 | Compensating workflow, lifecycle states, retries, and platform-only recovery tools.                               |
| Theme XSS or performance degradation      | Fixed block registry, Zod validation, sanitization, asset policies, SSR, and revision limits.                     |
| Custom-domain takeover/misrouting         | DNS verification, normalized unique domains, TLS status, canonical hosts, and audit events.                       |
| Shared-database noisy neighbor effects    | Tenant-scoped indexes, quotas, rate limits, Redis namespacing, metrics, and future extraction criteria.           |

## Delivery sequence

1. Bootstrap the pnpm/Turborepo workspace; pin and verify Medusa v2.
2. Implement tenant/domain/membership modules, migrations, RLS, provisioning workflow, and isolation tests.
3. Add tenant-scoped Medusa APIs/BFF boundaries and vendor portal authorization.
4. Deliver catalog, inventory, COD checkout, order operations, and audited tenant ownership checks.
5. Deliver theme schema, renderer, asset pipeline, editor, preview, publishing, and rollback.
6. Add eSewa/Khalti providers, credential management, webhook processing, observability, and custom-domain rollout.

## Sources

- [Store Module](https://docs.medusajs.com/resources/commerce-modules/store)
- [Sales Channel Module](https://docs.medusajs.com/resources/commerce-modules/sales-channel)
- [Publishable API keys and sales channels](https://docs.medusajs.com/resources/commerce-modules/sales-channel/publishable-api-keys)
- [Payment provider model](https://docs.medusajs.com/resources/commerce-modules/payment/payment-provider)
- [Payment checkout flow](https://docs.medusajs.com/resources/commerce-modules/payment/payment-flow)
