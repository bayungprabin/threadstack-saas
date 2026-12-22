import StoreModule from "@medusajs/medusa/store";
import { defineLink } from "@medusajs/framework/utils";

import TenantModule from "../modules/tenant";

export default defineLink(
  TenantModule.linkable.storeProfile,
  StoreModule.linkable.store,
);
