import { z } from "@medusajs/framework/zod";

export const CreateTenantInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1)
    .max(63)
    .regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/),
  display_name: z.string().trim().min(1).max(120),
});

export const UpdateTenantInputSchema = z.object({
  display_name: z.string().trim().min(1).max(120),
});

export const AddTenantMemberInputSchema = z.object({
  principal_id: z.string().trim().min(1).max(255),
  role: z.enum(["owner", "admin", "manager", "editor", "support"]),
});

export const CreateTenantDomainInputSchema = z.object({
  hostname: z.string().trim().min(1).max(253),
  type: z.enum(["platform_subdomain", "custom"]),
  canonical_redirect_target: z.string().trim().min(1).max(253).nullable().optional(),
});

export const CreateStoreProfileInputSchema = z.object({
  display_name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).nullable().optional(),
  logo_url: z.string().url().nullable().optional(),
  support_email: z.string().email().nullable().optional(),
  support_phone: z.string().trim().max(50).nullable().optional(),
});
