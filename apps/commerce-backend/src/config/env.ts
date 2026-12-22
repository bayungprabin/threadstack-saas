import { commerceEnvironmentSchema, type CommerceEnvironment } from '@threadstack/schemas';

export function getCommerceEnvironment(
  source: NodeJS.ProcessEnv = process.env,
): CommerceEnvironment {
  return commerceEnvironmentSchema.parse({
    NODE_ENV: source.NODE_ENV,
    DATABASE_URL: source.DATABASE_URL,
    REDIS_URL: source.REDIS_URL,
    STORE_CORS: source.STORE_CORS,
    ADMIN_CORS: source.ADMIN_CORS,
    AUTH_CORS: source.AUTH_CORS,
    JWT_SECRET: source.JWT_SECRET,
    COOKIE_SECRET: source.COOKIE_SECRET,
  });
}
