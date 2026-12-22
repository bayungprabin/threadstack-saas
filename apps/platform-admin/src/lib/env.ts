import { nextPublicEnvironmentSchema } from '@threadstack/schemas';

export const env = nextPublicEnvironmentSchema.parse({
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_COMMERCE_API_URL: process.env.NEXT_PUBLIC_COMMERCE_API_URL,
});
