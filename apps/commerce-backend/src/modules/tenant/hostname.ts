import { domainToASCII } from "node:url";

import { MedusaError } from "@medusajs/framework/utils";

const HOSTNAME_PATTERN =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*$/;

export function normalizeHostname(value: string): string {
  const hostname = domainToASCII(value.trim().replace(/\.$/, "").toLowerCase());

  if (!hostname || hostname.length > 253 || !HOSTNAME_PATTERN.test(hostname)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "The domain hostname is invalid.",
    );
  }

  return hostname;
}

export function hostnameFromHostHeader(hostHeader: string | undefined): string | null {
  if (!hostHeader || hostHeader.includes(",")) {
    return null;
  }

  try {
    const url = new URL(`http://${hostHeader}`);

    if (
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    ) {
      return null;
    }

    return normalizeHostname(url.hostname);
  } catch {
    return null;
  }
}
