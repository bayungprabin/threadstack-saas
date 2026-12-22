# Theme Engine and Page Builder

## Goal

Themes are independent from Medusa commerce internals. Vendors can compose and publish branded storefront pages while commerce data continues to come from tenant-scoped Medusa APIs. The engine accepts structured content and configuration, never executable vendor JavaScript.

```mermaid
flowchart LR
  Editor[Vendor page builder] --> Validate[Zod schema validation]
  Validate --> Draft[Draft revision]
  Draft --> Preview[Host-scoped preview]
  Preview --> Publish[Immutable published revision]
  Publish --> Cache[Invalidate tenant page/theme cache]
  Cache --> Renderer[Next.js server renderer]
  Renderer --> Blocks[Approved React block registry]
  Renderer --> Commerce[Tenant-scoped commerce data]
  Renderer --> Assets[Tenant S3 assets]
```

## Content model

A theme defines design tokens, layout defaults, allowed block types, and navigation defaults. A page defines a path, SEO metadata, a theme reference, and an ordered block tree. A revision stores an immutable, versioned JSON document. The editor uses dnd-kit to manipulate this document; it does not store arbitrary DOM or JSX.

Each registered block has:

- a stable block type and schema version;
- a Zod props schema and safe defaults;
- a server-renderable React implementation;
- explicit child-slot rules;
- optional tenant-scoped commerce-data requirements;
- migration logic for supported schema upgrades.

Initial blocks should include hero, rich text, image, product grid, collection grid, featured product, announcement, newsletter capture, FAQ, divider, and layout/container. Product and collection references must be resolved against the current tenant at render time.

## Safety model

- No vendor-provided JavaScript, inline event handlers, external script tags, arbitrary HTML, or dynamic component names.
- Rich text uses a constrained document format and sanitized rendering.
- Styling uses validated token values and approved responsive controls. Arbitrary CSS is not part of v1; advanced customization means composed layouts, design tokens, and registered blocks.
- Images and files are tenant-owned assets, validated by content type, size, checksum, and storage prefix. Use signed upload/download flows where objects are not public.
- Preview is authenticated for vendor members and always resolved through the current tenant context.

## Publishing lifecycle

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Preview: validate schema
  Preview --> Draft: edit
  Preview --> Published: publish validated revision
  Published --> Draft: create next revision
  Published --> Archived: replace or retire
```

Publication validates the complete document, records author and timestamp, increments a revision, atomically changes the published pointer, and invalidates only the affected tenant's caches. Rollback selects a prior valid immutable revision and republishes it as a new audit event.

## Interfaces

`packages/theme` is the stable boundary. It exports schemas, inferred types, registry metadata, migration functions, and renderer contracts. `apps/dashboard` owns editing UI; `apps/storefront` owns rendering; `apps/medusa` persists revisions and authorizes mutations. None of these applications reaches into another application's private theme implementation.

The renderer receives a `TenantContext`, a published theme/page revision, and server-fetched commerce view models. It does not query Medusa directly from client components and it never trusts IDs embedded in the page document without tenant ownership validation.
