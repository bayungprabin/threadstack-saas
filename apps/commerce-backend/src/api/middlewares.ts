import { defineMiddlewares } from "@medusajs/framework/http";

import { TENANT_MODULE } from "../modules/tenant";
import { hostnameFromHostHeader } from "../modules/tenant/hostname";
import type { TenantRequestContext } from "../modules/tenant/request-context";
import type TenantModuleService from "../modules/tenant/service";

const notFoundBody = { message: "Store not found." };

export default defineMiddlewares({
  routes: [
    {
      matcher: "/store*",
      middlewares: [
        (req, res, next) => {
          const hostname = hostnameFromHostHeader(req.headers.host);

          if (!hostname) {
            res.status(404).json(notFoundBody);
            return;
          }

          const tenantService =
            req.scope.resolve<InstanceType<typeof TenantModuleService>>(
              TENANT_MODULE,
            );

          tenantService
            .resolveTenantByHostname(hostname)
            .then((resolved) => {
              if (!resolved) {
                res.status(404).json(notFoundBody);
                return;
              }

              const tenantContext: TenantRequestContext = {
                id: resolved.tenant.id,
                slug: resolved.tenant.slug,
                hostname: resolved.domain.hostname,
              };
              req.context = { ...(req.context ?? {}), tenant: tenantContext };

              next();
            })
            .catch(next);
        },
      ],
    },
  ],
});
