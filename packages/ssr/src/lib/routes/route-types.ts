import type {
  PrerenderFallback,
  ServerRoute,
  ServerRouteClient,
  ServerRoutePrerender,
  ServerRoutePrerenderWithParams,
  ServerRouteServer,
} from '@angular/ssr';
import { RenderMode } from '@angular/ssr';
import { cachePolicyToHeaders, type NeuralCacheConfig } from '../cache/index.js';

export interface NeuralRouteOptions {
  cache?: NeuralCacheConfig;
  headers?: Record<string, string>;
  status?: number;
}

export interface NeuralPrerenderRouteOptions extends Omit<NeuralRouteOptions, 'status'> {
  fallback?: PrerenderFallback;
  getPrerenderParams?: () => Promise<Record<string, string>[]>;
}

export type NeuralServerRoute = ServerRoute;

export function defineNeuralServerRoutes<const TRoutes extends readonly ServerRoute[]>(
  routes: TRoutes,
): ServerRoute[] {
  validateServerRoutes(routes);
  return [...routes];
}

export const neuralRoute = {
  client(path: string, options: NeuralRouteOptions = {}): ServerRouteClient {
    return withRouteHeaders({
      path,
      renderMode: RenderMode.Client,
      status: options.status,
    } satisfies ServerRouteClient, options);
  },
  server(path: string, options: NeuralRouteOptions = {}): ServerRouteServer {
    return withRouteHeaders({
      path,
      renderMode: RenderMode.Server,
      status: options.status,
    } satisfies ServerRouteServer, options);
  },
  prerender(
    path: string,
    options: NeuralPrerenderRouteOptions = {},
  ): ServerRoutePrerender | ServerRoutePrerenderWithParams {
    const base = withRouteHeaders(
      {
        path,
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

function withRouteHeaders<TRoute extends ServerRoute>(
  route: TRoute,
  options: NeuralRouteOptions,
): TRoute {
  const cacheHeaders = cachePolicyToHeaders(options.cache).headers;
  const headers = {
    ...cacheHeaders,
    ...options.headers,
  };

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
      throw new Error(`Duplicate Neural SSR route "${route.path}" at index ${index}.`);
    }
    seen.add(key);

    if (route.path.includes('**') && route.path !== '**' && !route.path.endsWith('/**')) {
      throw new Error(`Wildcard route "${route.path}" must end in "/**" or be exactly "**".`);
    }

    if (route.renderMode === RenderMode.Prerender && 'status' in route) {
      throw new Error(`Prerender route "${route.path}" cannot define an HTTP status.`);
    }
  });
}
