import { model } from "@medusajs/framework/utils";

import StoreProfile from "./store-profile";
import TenantDomain from "./tenant-domain";
import TenantMember from "./tenant-member";

export const TenantStatus = {
  PENDING: "pending",
  ACTIVE: "active",
  SUSPENDED: "suspended",
  CLOSED: "closed",
} as const;

export type TenantStatusValue =
  (typeof TenantStatus)[keyof typeof TenantStatus];

const Tenant = model
  .define("tenant", {
    id: model.id().primaryKey(),
    slug: model.text(),
    display_name: model.text(),
    status: model.enum(TenantStatus),
    suspended_at: model.dateTime().nullable(),
    suspension_reason: model.text().nullable(),
    members: model.hasMany(() => TenantMember, { mappedBy: "tenant" }),
    domains: model.hasMany(() => TenantDomain, { mappedBy: "tenant" }),
    store_profile: model.hasOne(() => StoreProfile, { mappedBy: "tenant" }),
  })
  .indexes([
    {
      on: ["slug"],
      unique: true,
    },
    {
      on: ["status"],
    },
  ]);

export default Tenant;
