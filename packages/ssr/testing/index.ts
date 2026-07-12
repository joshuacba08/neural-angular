export interface NeuralTestingRequestContext {
  id: string;
  url: URL;
  origin: string;
  host: string;
  protocol: 'http:' | 'https:';
  locale?: string;
  trustedProxy: boolean;
}

export interface NeuralTestingCachePolicy {
  visibility: 'public' | 'private';
  noStore?: boolean;
}

export function createNeuralMockRequest(
  url = 'https://example.test/',
  init: RequestInit = {},
): Request {
  return new Request(url, init);
}

export function createNeuralMockRequestContext(url = 'https://example.test/'): NeuralTestingRequestContext {
  const parsed = new URL(url);
  return {
    id: 'test-request',
    url: parsed,
    origin: parsed.origin,
    host: parsed.host,
    protocol: parsed.protocol === 'https:' ? 'https:' : 'http:',
    trustedProxy: false,
  };
}

export function expectSafePrivateCache(policy: NeuralTestingCachePolicy): void {
  if (policy.visibility !== 'private' || policy.noStore !== true) {
    throw new Error('Expected a private no-store cache policy.');
  }
}
