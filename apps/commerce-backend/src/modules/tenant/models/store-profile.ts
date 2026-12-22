import { model } from "@medusajs/framework/utils";

import Tenant from "./tenant";

const StoreProfile = model
  .define("store_profile", {
    id: model.id().primaryKey(),
    display_name: model.text(),
    description: model.text().nullable(),
    logo_url: model.text().nullable(),
    support_email: model.text().nullable(),
    support_phone: model.text().nullable(),
    tenant: model.belongsTo(() => Tenant, { mappedBy: "store_profile" }),
  })
  .indexes([
    {
      on: ["tenant_id"],
      unique: true,
    },
  ]);

export default StoreProfile;
