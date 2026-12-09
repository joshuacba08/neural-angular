import type {
  PrerenderFallback,
  ServerRoute,
  ServerRouteClient,
  ServerRoutePrerender,
  ServerRoutePrerenderWithParams,
  ServerRouteServer,
} from '@angular/ssr';
import { RenderMode } from '@angular/ssr';
import {
  cachePolicyToHeaders,
  resolveCachePolicy,
  warnIfAssetCacheUsedForPage,
  type NeuralCacheConfig,
} from '../cache/index.js';

export interface NeuralRouteOptions {
  cache?: NeuralCacheConfig;
  headers?: Record<string, string>;
  status?: number;
}

export interface NeuralPrerenderRouteOptions extends Omit<
  NeuralRouteOptions,
  'status'
> {
  fallback?: PrerenderFallback;
  getPrerenderParams?: () => Promise<Record<string, string>[]>;
}

export type NeuralServerRoute = ServerRoute;

export function defineNeuralServerRoutes<
  const TRoutes extends readonly ServerRoute[],
>(routes: TRoutes): ServerRoute[] {
  validateServerRoutes(routes);
  return [...routes];
}

export const neuralRoute = {
  client(path: string, options: NeuralRouteOptions = {}): ServerRouteClient {
    return withRouteHeaders(
      {
        path: normalizeNeuralServerPath(path),
        renderMode: RenderMode.Client,
        status: options.status,
      } satisfies ServerRouteClient,
      options,
    );
  },
  server(path: string, options: NeuralRouteOptions = {}): ServerRouteServer {
    return withRouteHeaders(
      {
        path: normalizeNeuralServerPath(path),
        renderMode: RenderMode.Server,
        status: options.status,
      } satisfies ServerRouteServer,
      options,
    );
  },
  prerender(
    path: string,
    options: NeuralPrerenderRouteOptions = {},
  ): ServerRoutePrerender | ServerRoutePrerenderWithParams {
    const base = withRouteHeaders(
      {
        path: normalizeNeuralServerPath(path),
        renderMode: RenderMode.Prerender,
      } satisfies ServerRoutePrerender,
      options,
    );

    if (options.getPrerenderParams) {
      return {
        ...base,
        fallback: options.fallback,
        getPrerenderParams: options.getPrerenderParams,
      } satisfies ServerRoutePrerenderWithParams;
    }

    if (typeof options.fallback !== 'undefined') {
      throw new Error(
        `Neural SSR route "${path}" cannot define fallback without getPrerenderParams.`,
      );
    }

    return base;
  },
};

export function normalizeNeuralServerPath(path: string): string {
  if (typeof path !== 'string') {
    throw new Error('Neural SSR route path must be a string.');
  }

  if (/[\r\n\0]/.test(path)) {
    throw new Error(
      'Neural SSR route path contains invalid control characters.',
    );
  }

  if (path.includes('://') || /^[a-z][a-z0-9+.-]*:/i.test(path)) {
    throw new Error('Neural SSR route path must not be an absolute URL.');
  }

  if (path.includes('?')) {
    throw new Error('Neural SSR route path must not include a query string.');
  }

  if (path.includes('#')) {
    throw new Error('Neural SSR route path must not include a fragment.');
  }

  if (path === '' || path === '/') {
    return '';
  }

  const normalized = path.startsWith('/') ? path.slice(1) : path;

  if (normalized === '') {
    throw new Error(
      'Neural SSR route path cannot be empty after normalization.',
    );
  }

  if (normalized.startsWith('/')) {
    throw new Error(
      'Neural SSR route path must not contain multiple leading slashes.',
    );
  }

  if (normalized.includes('//')) {
    throw new Error('Neural SSR route path must not contain double slashes.');
  }

  if (
    normalized.includes('**') &&
    normalized !== '**' &&
    !normalized.endsWith('/**')
  ) {
    throw new Error(
      `Wildcard route "${path}" must end in "/**" or be exactly "**".`,
    );
  }

  const wildcardIndex = normalized.indexOf('**');
  if (wildcardIndex !== -1 && wildcardIndex !== normalized.length - 2) {
    throw new Error(`Wildcard route "${path}" must place "**" at the end.`);
  }

  return normalized;
}

function withRouteHeaders<TRoute extends ServerRoute>(
  route: TRoute,
  options: NeuralRouteOptions,
): TRoute {
  warnIfAssetCacheUsedForPage(options.cache);
  const policy = resolveCachePolicy(options.cache);
  const customHeaders = Object.entries(options.headers ?? {});
  if (policy) {
    for (const [name, value] of customHeaders) {
      if (name.toLowerCase() === 'vary') {
        policy.vary = [...(policy.vary ?? []), value];
      }
    }
  }
  const { headers } = cachePolicyToHeaders(policy);
  for (const [name, value] of customHeaders) {
    const key = name.toLowerCase();
    if (policy && key === 'vary') continue;
    const existing = Object.keys(headers).find(
      (field) => field.toLowerCase() === key,
    );
    headers[existing ?? name] = value;
  }

  return Object.keys(headers).length > 0
    ? ({
        ...route,
        headers,
      } as TRoute)
    : route;
}

function validateServerRoutes(routes: readonly ServerRoute[]): void {
  const seen = new Set<string>();

  routes.forEach((route, index) => {
    const key = `${route.path}:${route.renderMode}`;
    if (seen.has(key)) {
      throw new Error(
        `Duplicate Neural SSR route "${route.path}" at index ${index}.`,
      );
    }
    seen.add(key);

    if (
      route.path.includes('**') &&
      route.path !== '**' &&
      !route.path.endsWith('/**')
    ) {
      throw new Error(
        `Wildcard route "${route.path}" must end in "/**" or be exactly "**".`,
      );
    }

    if (route.renderMode === RenderMode.Prerender && 'status' in route) {
      throw new Error(
        `Prerender route "${route.path}" cannot define an HTTP status.`,
      );
    }
  });
}
