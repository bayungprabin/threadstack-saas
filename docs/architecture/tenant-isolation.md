# Tenant Resolution and Isolation

## Current implementation boundary

The tenant module resolves `/store*` Medusa requests using the normalized HTTP `Host` header. It attaches only the resolved tenant ID, slug, and hostname to the request context, and returns a generic 404 unless the domain is active and verified and the tenant is active. PostgreSQL RLS protects the tenant module's four custom tables. Vendor authentication, tenant-aware commerce resource mappings, and authorization for vendor operations are not implemented in this phase.

## Trust model

The hostname and authenticated principal establish tenant context. A request body, query string, browser storage value, JWT custom claim, sales-channel ID, or `x-tenant-id` header never establishes it.

```mermaid
flowchart TD
  H[Incoming HTTPS host] --> V{Normalized host is allowlisted?}
  V -- No --> X[404 / reject]
  V -- Yes --> D[Domain lookup: Redis then PostgreSQL]
  D --> A{Domain verified and tenant active?}
  A -- No --> X
  A -- Yes --> C[Create immutable TenantContext]
  C --> R[Route handler / server component]
  R --> Z{Authenticated vendor route?}
  Z -- Yes --> M[Verify tenant membership and role]
  Z -- No --> S[Apply tenant commerce mapping]
```

The current request context contains the internal tenant ID, slug, and canonical hostname. Future commerce mappings may add Store, sales-channel, region, stock-location, and publishable-key references. Request context is server-derived and cannot be constructed from client input.

## Domain handling

- Platform subdomains are recorded as verified when created. Reserve platform and operational subdomains before exposing tenant provisioning.
- Custom domains remain pending until a DNS/TLS verification flow marks them verified and active. That flow is not implemented yet. Normalize case, remove a trailing dot, convert IDNs to ASCII, and store the canonical hostname.
- Redirect aliases to a single canonical host. Unknown, suspended, pending, and mismatched domains do not reveal tenant existence.
- Cache active mappings with a short TTL and invalidate them when domains or tenant state change.

## Authorization matrix

| Actor                  | Permitted scope                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| Shopper                | Current host tenant and own tenant-local customer/cart/order data.                                   |
| Vendor member          | Current tenant only, limited by membership role.                                                     |
| Platform administrator | Platform operations through explicit platform authorization and audited impersonation/support flows. |
| Worker/webhook         | Persisted resource mapping or validated signed provider metadata only.                               |

Vendor portal requests must require both an authenticated identity and an active tenant membership derived from the resolved host. The module stores opaque principal IDs and can verify membership, but no vendor authentication or portal routes are implemented yet. Platform admin routes must never accept a vendor tenant context as sufficient authority.

## Commerce isolation controls

1. Planned tenant provisioning records the allowed Store, sales channel, region, stock location, and publishable API key.
2. Product create/update workflows require the current tenant and create the tenant-product ownership relation and sales-channel availability atomically.
3. Storefront reads use the resolved tenant sales channel. Custom Medusa Store routes manually filter queries because publishable-key scoping does not automatically protect custom route logic.
4. Cart mutation verifies that the cart's sales channel and region belong to the tenant, and that every variant is tenant-owned and available in that channel. Do not rely only on sales-channel visibility: Medusa documents that availability alone does not prevent an invalid purchase.
5. Order, fulfillment, refund, return, and customer queries begin from tenant-owned sales-channel/customer mappings and reject mismatches.
6. Vendor operations never call unrestricted Medusa Admin routes. They call custom tenant-aware routes or workflows.

## Payment and webhook isolation

COD uses Medusa's system provider. Future eSewa/Khalti providers are registered application-wide but receive tenant-specific credentials only after deriving tenant ownership from the cart or order. Credentials are envelope-encrypted or stored in a managed secret store, decrypted only in the provider execution boundary, and never returned to the browser or written to logs.

Webhook handlers verify provider signatures, resolve the internal payment/order, verify its tenant mapping, enforce idempotency, and record an audit event. Incoming host headers and provider metadata alone are insufficient for tenant selection.

## Required abuse tests

- Host header spoofing, custom-domain takeover, and cache invalidation after suspension.
- Tenant-ID, sales-channel-ID, cart-ID, product-ID, order-ID, and customer-ID substitution across two tenants.
- Vendor role escalation, stale membership, and direct Medusa Admin/API attempts.
- Cart completion with a product unavailable to the resolved tenant.
- Provider webhook replay, invalid signature, and cross-tenant payment reference.
- RLS denial for custom tables with missing, wrong, and platform contexts.
