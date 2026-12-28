import {
  defineNeuralApiRoute,
  toNeuralNodeHandler,
  type NeuralNodeHandler,
  type NeuralNodeHandlerOptions,
} from '@neuralangular/angular-ssr/server';
import { findConflicts } from '../lib/conflict.js';
import type { ApiCallContext, ApiRoute } from './handler.js';

/** The part of an Express application or router that `mountApi` needs. */
export interface ApiRouter {
  all(path: RegExp, handler: NeuralNodeHandler): unknown;
}

export interface ApiMountOptions extends NeuralNodeHandlerOptions {
  /**
   * Hand over what earlier middleware left on the request, for example
   * `(req: express.Request) => req.user`. Only `authenticate` receives it.
   */
  // A method, so the parameter can be the request type of Express.
  session?(request: Parameters<NeuralNodeHandler>[0]): unknown;
}

// Sorts after every character allowed in a static segment.
const PARAM = '\uffff';

/**
 * Register every operation, once per URL template. Call it before
 * `express.json()` and before the Angular fallback.
 *
 * Templates that differ only in parameter names share a URL, so they share a
 * registration. A static segment wins over a parameter in any array order.
 * Repeated IDs and URLs, or templates without a clear winner, throw.
 */
export function mountApi(
  app: ApiRouter,
  routes: readonly ApiRoute[],
  options: ApiMountOptions = {},
): void {
  const [conflict] = findConflicts(
    routes.map((route) => route.endpoint),
    ({ id, path }) => `${id} (${path})`,
  );
  if (conflict) throw new Error(`[neural-api] ${conflict}`);

  const groups = new Map<string, ApiRoute[]>();
  for (const route of routes) {
    const shape = route.endpoint.path.replace(/:[^/]+/g, PARAM);
    groups.set(shape, [...(groups.get(shape) ?? []), route]);
  }

  for (const shape of [...groups.keys()].sort()) {
    // A RegExp without groups keeps Express from decoding the parameters: it
    // would answer a malformed escape with its own error page.
    const pattern = shape.replaceAll('.', '\\.').replaceAll(PARAM, '[^/]+');
    const route = byMethod(groups.get(shape)!);
    app.all(new RegExp(`^${pattern}$`), (request, response) =>
      toNeuralNodeHandler(
        {
          ...route,
          fetch: (web, call) =>
            route.fetch(web, { ...call, session: options.session?.(request) }),
        },
        options,
      )(request, response),
    );
  }
}

function byMethod(routes: readonly ApiRoute[]) {
  const name = routes.map((route) => route.name).join(', ');
  const methods = routes.map((route) => route.endpoint.method);
  // Only receives undeclared methods, which it answers with 405 and `Allow`.
  const fallback = defineNeuralApiRoute({
    name,
    methods,
    handler: () => undefined,
  });
  return {
    name,
    methods,
    fetch: (request: Request, call: ApiCallContext) => {
      const method = request.method.toUpperCase();
      const route = routes.find((item) => item.endpoint.method === method);
      return (route ?? fallback).fetch(request, call);
    },
  };
}
