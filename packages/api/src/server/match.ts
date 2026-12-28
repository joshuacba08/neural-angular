import { findConflicts } from '../lib/conflict.js';
import type { ApiRoute } from './handler.js';

/** Every operation of one URL template. */
export interface ApiUrl {
  readonly pattern: RegExp;
  readonly routes: readonly ApiRoute[];
}

// Sorts after every character allowed in a static segment.
const PARAM = '\uffff';

/**
 * Group the operations by URL. The first pattern that matches a path is the
 * most specific one, in any order of `routes`. Conflicts throw.
 */
export function groupByUrl(routes: readonly ApiRoute[]): ApiUrl[] {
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
  return [...groups.keys()].sort().map((shape) => {
    // A RegExp without groups keeps Express from decoding the parameters: it
    // would answer a malformed escape with its own error page.
    const pattern = shape.replaceAll('.', '\\.').replaceAll(PARAM, '[^/]+');
    return {
      pattern: new RegExp(`^${pattern}$`),
      routes: groups.get(shape)!,
    };
  });
}
