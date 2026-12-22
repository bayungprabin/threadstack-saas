import type { EntityManager } from "@medusajs/framework/mikro-orm/core";
import type { Context } from "@medusajs/framework/types";

export type TenantTransactionContext = Context<EntityManager>;

export type TenantRlsContext = {
  platformAccess?: boolean;
  tenantId?: string;
  requestHost?: string;
};

export async function setTenantRlsContext(
  context: TenantTransactionContext,
  values: TenantRlsContext,
): Promise<void> {
  const manager = context.transactionManager;

  if (!manager) {
    throw new Error("Tenant RLS context requires an active Medusa transaction.");
  }

  await manager.getConnection().execute(
    "SELECT set_config('app.platform_access', ?, true), set_config('app.tenant_id', ?, true), set_config('app.request_host', ?, true)",
    [
      values.platformAccess ? "true" : "false",
      values.tenantId ?? "",
      values.requestHost ?? "",
    ],
  );
}
