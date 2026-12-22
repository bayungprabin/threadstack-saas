import type { FindConfig, InferEntityType } from "@medusajs/framework/types";
import {
  InjectTransactionManager,
  MedusaContext,
  MedusaError,
  MedusaService,
} from "@medusajs/framework/utils";
import type { ZodType } from "@medusajs/framework/zod";

import StoreProfile from "./models/store-profile";
import Tenant, { TenantStatus, type TenantStatusValue } from "./models/tenant";
import TenantDomain, {
  TenantDomainStatus,
  TenantDomainType,
  TenantDomainVerificationStatus,
} from "./models/tenant-domain";
import TenantMember, { TenantMemberStatus } from "./models/tenant-member";
import { normalizeHostname } from "./hostname";
import {
  setTenantRlsContext,
  type TenantTransactionContext,
} from "./rls-context";
import {
  AddTenantMemberInputSchema,
  CreateStoreProfileInputSchema,
  CreateTenantDomainInputSchema,
  CreateTenantInputSchema,
  UpdateTenantInputSchema,
} from "./validation";

type TenantRecord = InferEntityType<typeof Tenant>;
type TenantMemberRecord = InferEntityType<typeof TenantMember>;
type TenantDomainRecord = InferEntityType<typeof TenantDomain>;
type StoreProfileRecord = InferEntityType<typeof StoreProfile>;

type TenantFilters = {
  id?: string | string[];
  slug?: string;
  status?: TenantStatusValue | TenantStatusValue[];
};

type ResolvedTenant = {
  tenant: TenantRecord;
  domain: TenantDomainRecord;
};

type TenantRlsValues = {
  platformAccess?: boolean;
  tenantId?: string;
  requestHost?: string;
};

class TenantModuleService extends MedusaService({
  Tenant,
  TenantMember,
  TenantDomain,
  StoreProfile,
}) {
  override retrieveTenant = async (
    id: string,
    config: FindConfig<TenantRecord> = {},
  ): Promise<TenantRecord> =>
    this.withRlsContext({ platformAccess: true }, (context) =>
      super.retrieveTenant(id, config, context),
    );

  override listTenants = async (
    filters: TenantFilters = {},
    config: FindConfig<TenantRecord> = {},
  ): Promise<TenantRecord[]> =>
    this.withRlsContext({ platformAccess: true }, (context) =>
      super.listTenants(filters, config, context),
    );

  async createTenant(input: unknown): Promise<TenantRecord> {
    const data = this.parseInput(CreateTenantInputSchema, input);

    return this.withRlsContext({ platformAccess: true }, async (context) => {
      const existing = await super.listTenants(
        { slug: data.slug },
        {},
        context,
      );

      if (existing.length > 0) {
        throw new MedusaError(
          MedusaError.Types.DUPLICATE_ERROR,
          "A tenant with this slug already exists.",
        );
      }

      return super.createTenants(
        {
          ...data,
          status: TenantStatus.PENDING,
          suspended_at: null,
          suspension_reason: null,
        },
        context,
      );
    });
  }

  async updateTenant(id: string, input: unknown): Promise<TenantRecord> {
    const data = this.parseInput(UpdateTenantInputSchema, input);

    return this.withRlsContext({ platformAccess: true }, async (context) => {
      await super.retrieveTenant(id, {}, context);

      const [tenant] = await super.updateTenants(
        {
          selector: { id },
          data,
        },
        context,
      );

      if (!tenant) {
        throw new MedusaError(
          MedusaError.Types.UNEXPECTED_STATE,
          "The tenant could not be updated.",
        );
      }

      return tenant;
    });
  }

  async activateTenant(id: string): Promise<TenantRecord> {
    return this.transitionTenant(id, TenantStatus.ACTIVE);
  }

  async suspendTenant(id: string, reason?: string): Promise<TenantRecord> {
    if (reason && reason.trim().length > 500) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "The suspension reason cannot exceed 500 characters.",
      );
    }

    return this.transitionTenant(
      id,
      TenantStatus.SUSPENDED,
      reason?.trim() || null,
    );
  }

  async closeTenant(id: string): Promise<TenantRecord> {
    return this.transitionTenant(id, TenantStatus.CLOSED);
  }

  async addTenantMember(
    tenantId: string,
    input: unknown,
  ): Promise<TenantMemberRecord> {
    const data = this.parseInput(AddTenantMemberInputSchema, input);

    return this.withRlsContext({ tenantId }, async (context) => {
      const tenant = await super.retrieveTenant(tenantId, {}, context);

      if (
        tenant.status === TenantStatus.CLOSED ||
        tenant.status === TenantStatus.SUSPENDED
      ) {
        throw new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          "Members cannot be added to a suspended or closed tenant.",
        );
      }

      const existingMembers = await super.listTenantMembers(
        { principal_id: data.principal_id },
        {},
        context,
      );
      const existingMember = existingMembers.find(
        (member) => member.tenant_id === tenantId,
      );

      if (existingMember && existingMember.status !== TenantMemberStatus.REVOKED) {
        throw new MedusaError(
          MedusaError.Types.DUPLICATE_ERROR,
          "This principal already has a tenant membership.",
        );
      }

      if (existingMember) {
        const [member] = await super.updateTenantMembers(
          {
            selector: { id: existingMember.id },
            data: {
              role: data.role,
              status: TenantMemberStatus.ACTIVE,
              revoked_at: null,
            },
          },
          context,
        );

        if (!member) {
          throw new MedusaError(
            MedusaError.Types.UNEXPECTED_STATE,
            "The revoked tenant membership could not be reactivated.",
          );
        }

        return member;
      }

      return super.createTenantMembers(
        {
          tenant_id: tenantId,
          principal_id: data.principal_id,
          role: data.role,
          status: TenantMemberStatus.ACTIVE,
          invited_at: null,
          revoked_at: null,
        },
        context,
      );
    });
  }

  async removeTenantMember(
    tenantId: string,
    principalId: string,
  ): Promise<TenantMemberRecord> {
    const validatedPrincipalId = this.parseInput(
      AddTenantMemberInputSchema.shape.principal_id,
      principalId,
    );

    return this.withRlsContext({ tenantId }, async (context) => {
      const members = await super.listTenantMembers(
        { principal_id: validatedPrincipalId },
        {},
        context,
      );
      const member = members.find(
        (candidate) => candidate.tenant_id === tenantId,
      );

      if (!member) {
        throw new MedusaError(
          MedusaError.Types.NOT_FOUND,
          "The tenant membership was not found.",
        );
      }

      if (member.status === TenantMemberStatus.REVOKED) {
        return member;
      }

      const [revokedMember] = await super.updateTenantMembers(
        {
          selector: { id: member.id },
          data: {
            status: TenantMemberStatus.REVOKED,
            revoked_at: new Date(),
          },
        },
        context,
      );

      if (!revokedMember) {
        throw new MedusaError(
          MedusaError.Types.UNEXPECTED_STATE,
          "The tenant membership could not be revoked.",
        );
      }

      return revokedMember;
    });
  }

  async verifyTenantMembership(
    tenantId: string,
    principalId: string,
  ): Promise<boolean> {
    const validatedPrincipalId = this.parseInput(
      AddTenantMemberInputSchema.shape.principal_id,
      principalId,
    );

    return this.withRlsContext({ tenantId }, async (context) => {
      const tenant = await super.retrieveTenant(tenantId, {}, context);

      if (tenant.status !== TenantStatus.ACTIVE) {
        return false;
      }

      const members = await super.listTenantMembers(
        {
          principal_id: validatedPrincipalId,
          status: TenantMemberStatus.ACTIVE,
        },
        {},
        context,
      );

      return members.some((member) => member.tenant_id === tenantId);
    });
  }

  async createTenantDomain(
    tenantId: string,
    input: unknown,
  ): Promise<TenantDomainRecord> {
    const data = this.parseInput(CreateTenantDomainInputSchema, input);
    const hostname = normalizeHostname(data.hostname);

    return this.withRlsContext({ tenantId }, async (context) => {
      await super.retrieveTenant(tenantId, {}, context);
      const isPlatformSubdomain =
        data.type === TenantDomainType.PLATFORM_SUBDOMAIN;

      return super.createTenantDomains(
        {
          tenant_id: tenantId,
          hostname,
          type: data.type,
          status: isPlatformSubdomain
            ? TenantDomainStatus.ACTIVE
            : "inactive",
          verification_status: isPlatformSubdomain
            ? TenantDomainVerificationStatus.VERIFIED
            : TenantDomainVerificationStatus.PENDING,
          verified_at: isPlatformSubdomain ? new Date() : null,
          canonical_redirect_target: data.canonical_redirect_target
            ? normalizeHostname(data.canonical_redirect_target)
            : null,
        },
        context,
      );
    });
  }

  async createStoreProfile(
    tenantId: string,
    input: unknown,
  ): Promise<StoreProfileRecord> {
    const data = this.parseInput(CreateStoreProfileInputSchema, input);

    return this.withRlsContext({ tenantId }, async (context) => {
      await super.retrieveTenant(tenantId, {}, context);

      const existingProfiles = await super.listStoreProfiles(
        { tenant_id: tenantId },
        {},
        context,
      );

      if (existingProfiles.length > 0) {
        throw new MedusaError(
          MedusaError.Types.DUPLICATE_ERROR,
          "The tenant already has a store profile.",
        );
      }

      return super.createStoreProfiles(
        {
          ...data,
          tenant_id: tenantId,
        },
        context,
      );
    });
  }

  async retrieveStoreProfileForTenant(
    tenantId: string,
    profileId: string,
  ): Promise<StoreProfileRecord> {
    return this.withRlsContext({ tenantId }, async (context) => {
      const profile = await super.retrieveStoreProfile(
        profileId,
        {},
        context,
      );

      if (profile.tenant_id !== tenantId) {
        throw new MedusaError(
          MedusaError.Types.NOT_FOUND,
          "The store profile was not found for this tenant.",
        );
      }

      return profile;
    });
  }

  async resolveTenantByHostname(
    hostname: string,
  ): Promise<ResolvedTenant | null> {
    const normalizedHostname = normalizeHostname(hostname);

    return this.withRlsContext(
      { requestHost: normalizedHostname },
      async (context) => {
        const domains = await super.listTenantDomains(
          {
            hostname: normalizedHostname,
            status: TenantDomainStatus.ACTIVE,
            verification_status: TenantDomainVerificationStatus.VERIFIED,
          },
          {},
          context,
        );
        const domain = domains[0];

        if (!domain) {
          return null;
        }

        await setTenantRlsContext(context, {
          tenantId: domain.tenant_id,
        });
        const tenant = await super.retrieveTenant(
          domain.tenant_id,
          {},
          context,
        );

        if (tenant.status !== TenantStatus.ACTIVE) {
          return null;
        }

        return { tenant, domain };
      },
    );
  }

  private async transitionTenant(
    id: string,
    nextStatus: TenantStatusValue,
    suspensionReason: string | null = null,
  ): Promise<TenantRecord> {
    return this.withRlsContext(
      { platformAccess: true },
      async (context) => {
        const tenant = await super.retrieveTenant(id, {}, context);

        if (tenant.status === nextStatus) {
          return tenant;
        }

        if (tenant.status === TenantStatus.CLOSED) {
          throw new MedusaError(
            MedusaError.Types.NOT_ALLOWED,
            "Closed tenants cannot change status.",
          );
        }

        const activatableStatuses: TenantStatusValue[] = [
          TenantStatus.PENDING,
          TenantStatus.SUSPENDED,
        ];
        const suspendableStatuses: TenantStatusValue[] = [
          TenantStatus.PENDING,
          TenantStatus.ACTIVE,
        ];
        const canActivate =
          nextStatus === TenantStatus.ACTIVE &&
          activatableStatuses.includes(tenant.status);
        const canSuspend =
          nextStatus === TenantStatus.SUSPENDED &&
          suspendableStatuses.includes(tenant.status);
        const canClose = nextStatus === TenantStatus.CLOSED;

        if (!canActivate && !canSuspend && !canClose) {
          throw new MedusaError(
            MedusaError.Types.NOT_ALLOWED,
            `Cannot change tenant status from ${tenant.status} to ${nextStatus}.`,
          );
        }

        const [updatedTenant] = await super.updateTenants(
          {
            selector: { id },
            data: {
              status: nextStatus,
              suspended_at:
                nextStatus === TenantStatus.SUSPENDED ? new Date() : null,
              suspension_reason:
                nextStatus === TenantStatus.SUSPENDED
                  ? suspensionReason
                  : null,
            },
          },
          context,
        );

        if (!updatedTenant) {
          throw new MedusaError(
            MedusaError.Types.UNEXPECTED_STATE,
            "The tenant status could not be updated.",
          );
        }

        return updatedTenant;
      },
    );
  }

  private withRlsContext<T>(
    values: TenantRlsValues,
    operation: (context: TenantTransactionContext) => Promise<T>,
  ): Promise<T> {
    return this.executeWithRlsContext(values, operation);
  }

  @InjectTransactionManager()
  private async executeWithRlsContext<T>(
    values: TenantRlsValues,
    operation: (context: TenantTransactionContext) => Promise<T>,
    @MedusaContext() context: TenantTransactionContext = {},
  ): Promise<T> {
    await setTenantRlsContext(context, values);
    return operation(context);
  }

  private parseInput<Output>(
    schema: ZodType<Output>,
    input: unknown,
  ): Output {
    const result = schema.safeParse(input);

    if (!result.success) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        result.error.message,
      );
    }

    return result.data;
  }
}

export default TenantModuleService;
