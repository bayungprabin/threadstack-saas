import { z } from 'zod';

export const nodeEnvironmentSchema = z.enum(['development', 'test', 'production']);

export const nextPublicEnvironmentSchema = z.object({
  NODE_ENV: nodeEnvironmentSchema.default('development'),
  NEXT_PUBLIC_COMMERCE_API_URL: z.string().url().default('http://localhost:9000'),
});

export const commerceEnvironmentSchema = z.object({
  NODE_ENV: nodeEnvironmentSchema.default('development'),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  STORE_CORS: z.string().min(1),
  ADMIN_CORS: z.string().min(1),
  AUTH_CORS: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  COOKIE_SECRET: z.string().min(32),
});

export type NextPublicEnvironment = z.infer<typeof nextPublicEnvironmentSchema>;
export type CommerceEnvironment = z.infer<typeof commerceEnvironmentSchema>;
