import { createRemoteLinkStep } from "@medusajs/medusa/core-flows";
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils";
import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk";
import type { Query } from "@medusajs/framework/types";

import TenantModuleService from "../modules/tenant/service";
import { TENANT_MODULE } from "../modules/tenant";

type LinkTenantStoreProfileInput = {
  tenant_id: string;
  store_profile_id: string;
  store_id: string;
};

const validateTenantStoreProfileStep = createStep(
  "validate-tenant-store-profile-link",
  async (
    input: LinkTenantStoreProfileInput,
    { container },
  ): Promise<StepResponse<LinkTenantStoreProfileInput>> => {
    const tenantService = container.resolve<
      InstanceType<typeof TenantModuleService>
    >(TENANT_MODULE);
    const query = container.resolve<Query>(ContainerRegistrationKeys.QUERY);

    await tenantService.retrieveStoreProfileForTenant(
      input.tenant_id,
      input.store_profile_id,
    );

    const { data: stores } = await query.graph({
      entity: "store",
      fields: ["id"],
      filters: { id: input.store_id },
    });

    if (stores.length === 0) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "The Medusa Store was not found.",
      );
    }

    return new StepResponse(input);
  },
);

const linkTenantStoreProfileWorkflow = createWorkflow(
  "link-tenant-store-profile",
  (input: LinkTenantStoreProfileInput) => {
    const validatedInput = validateTenantStoreProfileStep(input);
    const linkData = transform(validatedInput, (data) => [
      {
        [TENANT_MODULE]: {
          store_profile_id: data.store_profile_id,
        },
        [Modules.STORE]: {
          store_id: data.store_id,
        },
      },
    ]);
    const link = createRemoteLinkStep(linkData);

    return new WorkflowResponse(link);
  },
);

export default linkTenantStoreProfileWorkflow;
