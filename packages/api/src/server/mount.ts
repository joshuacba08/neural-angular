import {
  defineNeuralApiRoute,
  toNeuralNodeHandler,
  type NeuralApiRoute,
  type NeuralNodeHandler,
  type NeuralNodeHandlerOptions,
} from '@neuralangular/angular-ssr/server';
import { findConflicts } from '../lib/conflict.js';
import type { ApiRoute } from './handler.js';

/** The part of an Express application or router that `mountApi` needs. */
export interface ApiRouter {
  all(path: RegExp, handler: NeuralNodeHandler): unknown;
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
  options: NeuralNodeHandlerOptions = {},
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
    app.all(
      new RegExp(`^${pattern}$`),
      toNeuralNodeHandler(byMethod(groups.get(shape)!), options),
    );
  }
}

function byMethod(routes: readonly ApiRoute[]): NeuralApiRoute {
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
    fetch: (request, call) => {
      const method = request.method.toUpperCase();
      const route = routes.find((item) => item.endpoint.method === method);
      return (route ?? fallback).fetch(request, call);
    },
  };
}
