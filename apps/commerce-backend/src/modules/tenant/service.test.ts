import assert from "node:assert/strict";
import { test } from "node:test";

import TenantModuleService from "./service";
import { hostnameFromHostHeader } from "./hostname";

type TestRow = Record<string, unknown> & { id: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function createCrudService(prefix: string) {
  const rows = new Map<string, TestRow>();
  let nextId = 1;

  return class {
    static async create(input: unknown): Promise<TestRow> {
      if (!isRecord(input)) {
        throw new Error("Expected an object for create.");
      }

      const row = { ...input, id: `${prefix}_${nextId++}` };
      rows.set(row.id, row);
      return row;
    }

    static async list(filters: unknown): Promise<TestRow[]> {
      if (!isRecord(filters)) {
        return [...rows.values()];
      }

      return [...rows.values()].filter((row) =>
        Object.entries(filters).every(([key, value]) => {
          const current = row[key];
          return Array.isArray(value)
            ? value.includes(current)
            : current === value;
        }),
      );
    }

    static async retrieve(id: string): Promise<TestRow> {
      const row = rows.get(id);

      if (!row) {
        throw new Error(`Record ${id} was not found.`);
      }

      return row;
    }

    static async update(input: unknown): Promise<TestRow[]> {
      if (!isRecord(input) || !isRecord(input.selector) || !isRecord(input.data)) {
        throw new Error("Expected selector and data for update.");
      }

      const id = input.selector.id;

      if (typeof id !== "string") {
        throw new Error("Expected an id selector.");
      }

      const row = rows.get(id);

      if (!row) {
        return [];
      }

      const updated = { ...row, ...input.data };
      rows.set(id, updated);
      return [updated];
    }
  };
}

function createTenantService() {
  const executions: Array<{ sql: string; parameters: unknown[] }> = [];
  const manager = {
    getConnection: () => ({
      execute: async (sql: string, parameters: unknown[] = []) => {
        executions.push({ sql, parameters });
        return [];
      },
    }),
  };
  const baseRepository = {
    transaction: async <T>(
      operation: (transactionManager: typeof manager) => Promise<T>,
    ) => operation(manager),
    getFreshManager: () => manager,
    serialize: async <T>(value: T) => value,
  };

  const container = {
    baseRepository,
    tenantService: createCrudService("ten"),
    tenantMemberService: createCrudService("tm"),
    tenantDomainService: createCrudService("td"),
    storeProfileService: createCrudService("sp"),
  };

  return {
    service: new TenantModuleService(container),
    executions,
  };
}

test("tenant creation, status transitions, and closed-terminal behavior", async () => {
  const { service, executions } = createTenantService();
  const tenant = await service.createTenant({
    slug: "ThreadStack",
    display_name: "ThreadStack",
  });

  assert.equal(tenant.slug, "threadstack");
  assert.equal(tenant.status, "pending");
  assert.equal((await service.activateTenant(tenant.id)).status, "active");
  assert.equal((await service.suspendTenant(tenant.id, "review")).status, "suspended");
  assert.equal((await service.activateTenant(tenant.id)).status, "active");
  assert.equal((await service.closeTenant(tenant.id)).status, "closed");

  await assert.rejects(
    service.activateTenant(tenant.id),
    /Closed tenants cannot change status/,
  );
  await assert.rejects(
    service.createTenant({
      slug: "threadstack",
      display_name: "Duplicate",
    }),
    /already exists/,
  );

  assert.ok(executions.some(({ parameters }) => parameters[0] === "true"));
});

test("membership revocation prevents duplicates and reuses the same record", async () => {
  const { service } = createTenantService();
  const tenant = await service.createTenant({
    slug: "brand-one",
    display_name: "Brand One",
  });
  await service.activateTenant(tenant.id);

  const member = await service.addTenantMember(tenant.id, {
    principal_id: "principal-1",
    role: "owner",
  });

  assert.equal(member.status, "active");
  assert.equal(
    await service.verifyTenantMembership(tenant.id, "principal-1"),
    true,
  );
  await assert.rejects(
    service.addTenantMember(tenant.id, {
      principal_id: "principal-1",
      role: "admin",
    }),
    /already has a tenant membership/,
  );

  const revoked = await service.removeTenantMember(tenant.id, "principal-1");
  assert.equal(revoked.status, "revoked");
  assert.equal(
    await service.verifyTenantMembership(tenant.id, "principal-1"),
    false,
  );

  const reactivated = await service.addTenantMember(tenant.id, {
    principal_id: "principal-1",
    role: "admin",
  });

  assert.equal(reactivated.id, member.id);
  assert.equal(reactivated.role, "admin");
  assert.equal(reactivated.status, "active");
});

test("hostname resolution requires an active tenant and a verified domain", async () => {
  const { service } = createTenantService();
  const tenant = await service.createTenant({
    slug: "brand-two",
    display_name: "Brand Two",
  });
  await service.createTenantDomain(tenant.id, {
    hostname: "Shop.Example.com.",
    type: "platform_subdomain",
  });

  assert.equal(await service.resolveTenantByHostname("shop.example.com"), null);

  await service.activateTenant(tenant.id);
  const resolved = await service.resolveTenantByHostname("shop.example.com");

  assert.equal(resolved?.tenant.id, tenant.id);
  assert.equal(resolved?.domain.hostname, "shop.example.com");
  assert.equal(
    await service.resolveTenantByHostname("other.example.com"),
    null,
  );

  await service.suspendTenant(tenant.id, "review");
  assert.equal(await service.resolveTenantByHostname("shop.example.com"), null);
});

test("host header parsing strips ports and rejects malformed values", () => {
  assert.equal(
    hostnameFromHostHeader("Shop.Example.com:9000"),
    "shop.example.com",
  );
  assert.equal(hostnameFromHostHeader("shop.example.com,evil.test"), null);
  assert.equal(hostnameFromHostHeader("user@shop.example.com"), null);
});
