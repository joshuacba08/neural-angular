import { isDevMode } from '@angular/core';

export type NeuralCachePreset =
  | 'public-static'
  | 'public-short'
  | 'public-swr'
  | 'private-revalidate'
  | 'private-no-store'
  | 'immutable-asset';

export type NeuralPageCachePreset = Exclude<
  NeuralCachePreset,
  'immutable-asset'
>;

export type NeuralAssetCachePreset = 'immutable-asset';

export interface NeuralCachePolicy {
  visibility: 'public' | 'private';
  maxAge?: number;
  sharedMaxAge?: number;
  staleWhileRevalidate?: number;
  staleIfError?: number;
  noStore?: boolean;
  mustRevalidate?: boolean;
  immutable?: boolean;
  vary?: string[];
  etag?: string;
  lastModified?: string | Date;
  surrogateControl?: string;
  tags?: string[];
  allowPublicCookieVary?: boolean;
}

export type NeuralCacheConfig = NeuralCachePreset | NeuralCachePolicy;

export interface NeuralResolvedHeaders {
  headers: Record<string, string>;
  tags?: string[];
}

const CACHE_PRESETS: Record<NeuralCachePreset, NeuralCachePolicy> = {
  'public-static': {
    visibility: 'public',
    maxAge: 3600,
    sharedMaxAge: 86400,
    staleWhileRevalidate: 604800,
  },
  'public-short': {
    visibility: 'public',
    maxAge: 60,
    sharedMaxAge: 300,
    staleWhileRevalidate: 900,
  },
  'public-swr': {
    visibility: 'public',
    maxAge: 0,
    sharedMaxAge: 300,
    staleWhileRevalidate: 3600,
  },
  'private-revalidate': {
    visibility: 'private',
    maxAge: 0,
    mustRevalidate: true,
  },
  'private-no-store': {
    visibility: 'private',
    noStore: true,
  },
  'immutable-asset': {
    visibility: 'public',
    maxAge: 31536000,
    sharedMaxAge: 31536000,
    immutable: true,
  },
};

export function resolveCachePolicy(
  cache?: NeuralCacheConfig,
): NeuralCachePolicy | undefined {
  if (!cache) {
    return undefined;
  }

  return typeof cache === 'string' ? { ...CACHE_PRESETS[cache] } : { ...cache };
}

export function serializeCacheControl(cache: NeuralCachePolicy): string {
  validateCachePolicy(cache);

  if (cache.noStore) {
    return `${cache.visibility}, no-store`;
  }

  const directives: string[] = [cache.visibility];
  pushNumberDirective(directives, 'max-age', cache.maxAge);
  pushNumberDirective(directives, 's-maxage', cache.sharedMaxAge);
  pushNumberDirective(
    directives,
    'stale-while-revalidate',
    cache.staleWhileRevalidate,
  );
  pushNumberDirective(directives, 'stale-if-error', cache.staleIfError);

  if (cache.mustRevalidate) {
    directives.push('must-revalidate');
  }

  if (cache.immutable) {
    directives.push('immutable');
  }

  return directives.join(', ');
}

export function cachePolicyToHeaders(
  cache?: NeuralCacheConfig,
): NeuralResolvedHeaders {
  const policy = resolveCachePolicy(cache);

  if (!policy) {
    return { headers: {} };
  }

  const headers: Record<string, string> = {
    'Cache-Control': serializeCacheControl(policy),
  };

  const vary = normalizeVary(policy.vary);
  if (vary.length > 0) {
    headers['Vary'] = vary.join(', ');
  }

  if (policy.etag) {
    validateEtag(policy.etag);
    headers['ETag'] = policy.etag;
  }

  if (policy.lastModified) {
    headers['Last-Modified'] =
      policy.lastModified instanceof Date
        ? policy.lastModified.toUTCString()
        : policy.lastModified;
  }

  if (policy.surrogateControl) {
    headers['Surrogate-Control'] = policy.surrogateControl;
  }

  return { headers, tags: policy.tags };
}

export const neuralCache = {
  publicStatic(): NeuralCachePolicy {
    return resolveCachePolicy('public-static')!;
  },
  publicSwr(options: Partial<NeuralCachePolicy> = {}): NeuralCachePolicy {
    return {
      ...resolveCachePolicy('public-swr')!,
      ...options,
      visibility: 'public',
    };
  },
  privateNoStore(): NeuralCachePolicy {
    return resolveCachePolicy('private-no-store')!;
  },
  disabled(): NeuralCachePolicy {
    return resolveCachePolicy('private-no-store')!;
  },
  withHeaders(policy: NeuralCacheConfig): NeuralResolvedHeaders {
    return cachePolicyToHeaders(policy);
  },
};

export function validateCachePolicy(cache: NeuralCachePolicy): void {
  if (cache.noStore && cache.visibility === 'public') {
    throw new Error(
      'Neural SSR cache policy cannot combine public visibility with no-store.',
    );
  }

  if (
    cache.visibility === 'private' &&
    typeof cache.sharedMaxAge === 'number'
  ) {
    throw new Error(
      'Neural SSR cache policy cannot combine private visibility with s-maxage.',
    );
  }

  if (cache.noStore) {
    for (const key of [
      'maxAge',
      'sharedMaxAge',
      'staleWhileRevalidate',
      'staleIfError',
    ] as const) {
      if (typeof cache[key] === 'number' && cache[key] > 0) {
        throw new Error(
          `Neural SSR cache policy cannot combine no-store with ${key}.`,
        );
      }
    }
  }

  if (cache.mustRevalidate && cache.immutable) {
    throw new Error(
      'Neural SSR cache policy cannot combine must-revalidate with immutable.',
    );
  }

  if (
    cache.visibility === 'public' &&
    normalizeVary(cache.vary).some(
      (header) => header.toLowerCase() === 'cookie',
    ) &&
    cache.allowPublicCookieVary !== true
  ) {
    throw new Error(
      'Neural SSR public cache policy cannot vary on Cookie without explicit opt-in.',
    );
  }

  for (const [key, value] of Object.entries(cache)) {
    if (
      [
        'maxAge',
        'sharedMaxAge',
        'staleWhileRevalidate',
        'staleIfError',
      ].includes(key) &&
      typeof value === 'number' &&
      (!Number.isInteger(value) || value < 0)
    ) {
      throw new Error(
        `Neural SSR cache policy "${key}" must be a non-negative integer.`,
      );
    }
  }
}

export function normalizeVary(vary: string[] | undefined): string[] {
  const fields = new Map<string, string>();
  for (const value of vary ?? []) {
    for (const entry of value.split(',')) {
      const field = entry.trim();
      if (!field) continue;
      if (!/^[!#$%&'*+.^_`|~0-9a-z-]+$/i.test(field) || /[\r\n]/.test(entry)) {
        throw new Error('Neural SSR Vary contains an invalid field name.');
      }
      const key = field.toLowerCase();
      if (!fields.has(key)) fields.set(key, field);
    }
  }
  return [...fields.values()].sort((a, b) => a.localeCompare(b));
}

export interface NeuralEtagOptions {
  strength?: 'weak' | 'strong';
}

export async function createNeuralEtag(
  body: string | ArrayBuffer | ArrayBufferView,
  options: NeuralEtagOptions = {},
): Promise<string> {
  const bytes = toBytes(body);
  const digest = await globalThis.crypto?.subtle?.digest(
    'SHA-256',
    toDigestBuffer(bytes),
  );
  const hash = digest
    ? toBase64Url(new Uint8Array(digest))
    : fallbackHash(bytes).toString(36);
  const tag = `"${hash}"`;

  return options.strength === 'strong' ? tag : `W/${tag}`;
}

export function validateEtag(etag: string): void {
  if (!/^(?:W\/)?"[\x21\x23-\x7E]*"$/.test(etag)) {
    throw new Error('Neural SSR ETag value is invalid.');
  }
}

export function warnIfAssetCacheUsedForPage(
  cache: NeuralCacheConfig | undefined,
): void {
  if (cache === 'immutable-asset' && isDevModeEnabled()) {
    console.warn(
      'Neural SSR cache preset "immutable-asset" is intended for fingerprinted assets, not HTML routes.',
    );
  }
}

function pushNumberDirective(
  directives: string[],
  name: string,
  value: number | undefined,
): void {
  if (typeof value === 'number') {
    directives.push(`${name}=${value}`);
  }
}

function toBytes(body: string | ArrayBuffer | ArrayBufferView): Uint8Array {
  if (typeof body === 'string') {
    return new TextEncoder().encode(body);
  }

  if (body instanceof ArrayBuffer) {
    return new Uint8Array(body);
  }

  return new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
}

function toDigestBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

function fallbackHash(bytes: Uint8Array): number {
  let hash = 5381;
  for (const byte of bytes) {
    hash = (hash * 33) ^ byte;
  }
  return hash >>> 0;
}

function isDevModeEnabled(): boolean {
  return isDevMode();
}
