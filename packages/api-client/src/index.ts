export interface ApiClientOptions {
  readonly baseUrl: string;
  readonly fetch?: typeof fetch;
}

export interface ApiClient {
  readonly baseUrl: string;
  request(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export function createApiClient({
  baseUrl,
  fetch: fetchImplementation = fetch,
}: ApiClientOptions): ApiClient {
  const normalizedBaseUrl = baseUrl.replace(/\/$/, '');

  return {
    baseUrl: normalizedBaseUrl,
    request(input, init) {
      const path = typeof input === 'string' ? input : input.toString();
      const url = path.startsWith('http')
        ? path
        : `${normalizedBaseUrl}/${path.replace(/^\//, '')}`;

      return fetchImplementation(url, init);
    },
  };
}
