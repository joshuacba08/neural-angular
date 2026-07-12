export type NeuralCachePreset =
  | 'public-static'
  | 'public-short'
  | 'public-swr'
  | 'private-revalidate'
  | 'private-no-store'
  | 'immutable-asset';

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
    vary: ['Cookie', 'Authorization'],
  },
  'immutable-asset': {
    visibility: 'public',
    maxAge: 31536000,
    sharedMaxAge: 31536000,
    immutable: true,
  },
};

export function resolveCachePolicy(cache?: NeuralCacheConfig): NeuralCachePolicy | undefined {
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
  pushNumberDirective(directives, 'stale-while-revalidate', cache.staleWhileRevalidate);
  pushNumberDirective(directives, 'stale-if-error', cache.staleIfError);

  if (cache.mustRevalidate) {
    directives.push('must-revalidate');
  }

  if (cache.immutable) {
    directives.push('immutable');
  }

  return directives.join(', ');
}

export function cachePolicyToHeaders(cache?: NeuralCacheConfig): NeuralResolvedHeaders {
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
    throw new Error('Neural SSR cache policy cannot combine public visibility with no-store.');
  }

  for (const [key, value] of Object.entries(cache)) {
    if (
      ['maxAge', 'sharedMaxAge', 'staleWhileRevalidate', 'staleIfError'].includes(key) &&
      typeof value === 'number' &&
      (!Number.isInteger(value) || value < 0)
    ) {
      throw new Error(`Neural SSR cache policy "${key}" must be a non-negative integer.`);
    }
  }
}

export function normalizeVary(vary: string[] | undefined): string[] {
  if (!vary) {
    return [];
  }

  return [...new Set(vary.map((header) => header.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
}

function pushNumberDirective(directives: string[], name: string, value: number | undefined): void {
  if (typeof value === 'number') {
    directives.push(`${name}=${value}`);
  }
}
