import type { ApiCallContext, ApiRoute } from './handler.js';
import { groupByUrl } from './match.js';

export interface LocalApiOptions {
  /** IDs that keep HTTP because they depend on other middleware. */
  exclude?: readonly string[];
}

/** One registered read, with the context of the page request. */
export interface LocalApiRead {
  readonly protected: boolean;
  fetch(request: Request, signal: AbortSignal): Promise<Response>;
}

/** Goes in the request context of Angular, where `provideLocalApi` finds it. */
export interface LocalApiContext {
  readonly neuralApi: {
    find(pathname: string): LocalApiRead | undefined;
  };
}

/**
 * Let the pages read the GET operations of `routes` without calling this same
 * server over HTTP. Call the result for each page and pass it to Angular:
 * `angularApp.handle(req, localApi({ session, clientIp }))`.
 *
 * The routes come from the server and not from the Angular configuration. The
 * build puts each one in its own bundle, so importing them there would create
 * a second copy, with its own quotas and connections.
 */
export function createLocalApi(
  routes: readonly ApiRoute[],
  options: LocalApiOptions = {},
): (call?: ApiCallContext) => LocalApiContext {
  const excluded = new Set(options.exclude);
  for (const id of excluded) {
    // A misspelled ID would skip the middleware that it depends on.
    if (!routes.some((route) => route.endpoint.id === id)) {
      throw new Error(`[neural-api] exclude: there is no operation ${id}.`);
    }
  }
  const urls = groupByUrl(routes);
  return (call = {}) => ({
    neuralApi: {
      find: (pathname) => {
        const route = urls
          .find(({ pattern }) => pattern.test(pathname))
          ?.routes.find(({ endpoint }) => endpoint.method === 'GET');
        if (!route || excluded.has(route.endpoint.id)) return undefined;
        return {
          protected: route.endpoint.protected === true,
          fetch: (request, signal) =>
            route.fetch(request, {
              ...call,
              signal: call.signal
                ? AbortSignal.any([call.signal, signal])
                : signal,
            }),
        };
      },
    },
  });
}
