# Database Conventions

PostgreSQL is shared across tenants. Business migrations belong to the owning Medusa custom module and must be version controlled. This foundation intentionally creates no tenant or commerce schema.

Future SaaS-owned tenant tables will use PostgreSQL row-level security as described in `docs/architecture/database-design.md`. Do not apply RLS to Medusa core tables without a version-specific compatibility review.
