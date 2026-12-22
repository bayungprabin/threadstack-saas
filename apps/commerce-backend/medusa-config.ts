import { defineConfig, loadEnv } from '@medusajs/framework/utils';

import { getCommerceEnvironment } from './src/config/env';

loadEnv(process.env.NODE_ENV || 'development', process.cwd());

const env = getCommerceEnvironment();

export default defineConfig({
  projectConfig: {
    databaseUrl: env.DATABASE_URL,
    redisUrl: env.REDIS_URL,
    http: {
      storeCors: env.STORE_CORS,
      adminCors: env.ADMIN_CORS,
      authCors: env.AUTH_CORS,
      jwtSecret: env.JWT_SECRET,
      cookieSecret: env.COOKIE_SECRET,
    },
  },
  modules: [
    {
      resolve: './src/modules/tenant',
    },
  ],
});
