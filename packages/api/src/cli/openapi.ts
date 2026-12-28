import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import type { OpenApiResult } from '../openapi/index.js';

interface Operation {
  readonly id: string;
  readonly method: string;
  readonly path: string;
}

/**
 * Import the module that calls createOpenApi. Unlike the routes, it does run,
 * so it should only import contracts.
 */
export async function loadOpenApi(file: string): Promise<OpenApiResult> {
  // Angular projects leave the extension out of relative imports, and often
  // have no "type" in their package.json.
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      let found: ReturnType<typeof next>;
      try {
        found = next(specifier, context);
      } catch (error) {
        if (!specifier.startsWith('.')) throw error;
        found = next(`${specifier}.ts`, context);
      }
      return found.url.endsWith('.ts')
        ? { ...found, format: 'module-typescript' }
        : found;
    },
  });
  let result: Partial<OpenApiResult> | undefined;
  try {
    ({ default: result } = await import(pathToFileURL(file).href));
  } catch (error) {
    const { message } = error as Error;
    throw new Error(`Could not import ${file}: ${message}`, { cause: error });
  } finally {
    hooks.deregister();
  }
  if (!result?.document?.paths || !Array.isArray(result.problems)) {
    throw new Error(
      `${file} must export the result of createOpenApi as default.`,
    );
  }
  return result as OpenApiResult;
}

/** The document lists contracts and the server has routes: compare them. */
export function renderOpenApi(
  { document }: OpenApiResult,
  routes: readonly Operation[],
): string {
  // The names of the parameters may differ.
  const key = (id: unknown, method: string, path: string) =>
    `${id} (${method.toUpperCase()} ${path.replace(/:[^/]+|\{.+?\}/g, '{}')})`;
  const served = new Set(routes.map((r) => key(r.id, r.method, r.path)));
  const described = new Set(
    Object.entries(document.paths).flatMap(([path, item]) =>
      Object.entries(item).map(([method, operation]) =>
        key(operation['operationId'], method, path),
      ),
    ),
  );
  const differences = [
    ...[...served]
      .filter((item) => !described.has(item))
      .map((item) => `${item} has a route, but createOpenApi did not get it.`),
    ...[...described]
      .filter((item) => !served.has(item))
      .map((item) => `${item} is in createOpenApi, but no route serves it.`),
  ].sort();
  if (differences.length) throw new Error(differences.join('\n'));
  return JSON.stringify(document, null, 2) + '\n';
}
