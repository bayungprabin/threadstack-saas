import { model } from "@medusajs/framework/utils";

import Tenant from "./tenant";

export const TenantMemberRole = {
  OWNER: "owner",
  ADMIN: "admin",
  MANAGER: "manager",
  EDITOR: "editor",
  SUPPORT: "support",
} as const;

export const TenantMemberStatus = {
  INVITED: "invited",
  ACTIVE: "active",
  REVOKED: "revoked",
} as const;

const TenantMember = model
  .define("tenant_member", {
    id: model.id().primaryKey(),
    principal_id: model.text(),
    role: model.enum(TenantMemberRole),
    status: model.enum(TenantMemberStatus),
    invited_at: model.dateTime().nullable(),
    revoked_at: model.dateTime().nullable(),
    tenant: model.belongsTo(() => Tenant, { mappedBy: "members" }),
  })
  .indexes([
    {
      on: ["tenant_id", "principal_id"],
      unique: true,
    },
    {
      on: ["tenant_id", "status"],
    },
  ]);

export default TenantMember;
