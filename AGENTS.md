# Project: Multi-Tenant Clothing Commerce SaaS

You are acting as the Senior Software Architect and Lead Full-Stack Engineer for this project.

We are building a multi-tenant, white-label clothing e-commerce SaaS platform targeting clothing brands and independent vendors in Nepal.

## Business requirements

- Every vendor gets an independent online storefront.
- Each vendor manages their own products, inventory, orders, customers, and store settings.
- Each vendor can customize their storefront independently.
- Vendors can use predefined themes or customize their website using a visual page builder.
- Support platform subdomains initially and custom domains later.
- Initial target market is Nepal.
- Initial currency is NPR.
- Support Cash on Delivery initially, with eSewa and Khalti integrations planned.
- The platform administrator manages all vendors and platform-level operations.

## Technology stack

- Frontend: Next.js, React, TypeScript.
- UI: Tailwind CSS and shadcn/ui.
- Backend: Medusa v2 and Node.js.
- Database: PostgreSQL.
- Cache and background jobs: Redis.
- State management: Zustand.
- Server state: TanStack Query.
- Validation: Zod.
- Drag and drop: dnd-kit.
- Package manager: pnpm.
- Monorepo: Turborepo.
- Storage: S3-compatible object storage.

## Architecture principles

1. Use a modular monolith initially.
2. Use shared infrastructure and shared database with tenant-aware data isolation.
3. Every tenant-owned resource must have enforced ownership.
4. Never trust tenant IDs supplied by the client.
5. Use Medusa modules, services, workflows, and Module Links appropriately.
6. Keep SaaS functionality separate from Medusa's core commerce functionality.
7. Keep the theme engine independent from the commerce backend.
8. Never execute arbitrary vendor-provided JavaScript.
9. Use TypeScript strict mode.
10. Avoid unnecessary abstractions and premature microservices.

## Code quality

- Follow consistent naming conventions.
- Prefer reusable components and modular architecture.
- Avoid `any` unless absolutely necessary.
- Avoid TypeScript non-null assertions.
- Use Zod for runtime validation.
- Handle errors explicitly.
- Add appropriate loading, empty, and error states.
- Write meaningful tests.
- Do not duplicate business logic.
- Do not introduce unnecessary dependencies.

## Development rules

- Before implementing a task, inspect the existing codebase.
- Never overwrite existing work without understanding it.
- Do not assume APIs or features exist in the installed Medusa version.
- Verify implementation against the documentation for the exact installed version.
- Do not invent Medusa methods, module APIs, or configuration options.
- Do not upgrade major dependencies without approval.
- Do not modify environment secrets.
- Never commit real credentials.
- Do not run destructive database operations without explicit approval.
- Keep database migrations version-controlled.
- Update documentation when architecture or implementation changes.

## Workflow

For every task:

1. Inspect the relevant existing implementation.
2. Explain the proposed approach briefly.
3. Implement only the requested scope.
4. Run relevant linting, type checks, and tests.
5. Fix errors introduced by the changes.
6. Summarize modified files.
7. Explain architectural decisions.
8. Mention remaining issues and next recommended task.

Do not implement multiple future phases unless explicitly requested.

Maintain these project principles throughout the development lifecycle.
