import { model } from "@medusajs/framework/utils";

import Tenant from "./tenant";

export const TenantDomainType = {
  PLATFORM_SUBDOMAIN: "platform_subdomain",
  CUSTOM: "custom",
} as const;

export const TenantDomainStatus = {
  ACTIVE: "active",
  INACTIVE: "inactive",
} as const;

export const TenantDomainVerificationStatus = {
  PENDING: "pending",
  VERIFIED: "verified",
  FAILED: "failed",
} as const;

const TenantDomain = model
  .define("tenant_domain", {
    id: model.id().primaryKey(),
    hostname: model.text(),
    type: model.enum(TenantDomainType),
    status: model.enum(TenantDomainStatus),
    verification_status: model.enum(TenantDomainVerificationStatus),
    verified_at: model.dateTime().nullable(),
    canonical_redirect_target: model.text().nullable(),
    tenant: model.belongsTo(() => Tenant, { mappedBy: "domains" }),
  })
  .indexes([
    {
      on: ["hostname"],
      unique: true,
    },
    {
      on: ["tenant_id", "status"],
    },
  ]);

export default TenantDomain;
