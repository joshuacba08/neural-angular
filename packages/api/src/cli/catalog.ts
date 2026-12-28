import ts from 'typescript';
import { findConflicts } from '../lib/conflict.js';
import { pathKeys } from '../lib/url.js';

/** An exported route, described by the types of its contract. */
interface CatalogRoute {
  readonly file: string;
  readonly name: string;
  readonly id: string;
  readonly method: string;
  readonly path: string;
  readonly status: number;
  readonly errors: Readonly<Record<string, number>>;
  readonly protected: boolean;
  readonly public: boolean;
}

/** `root` is an absolute path with forward slashes, like those of TypeScript. */
export function isRouteFile(root: string, file: string): boolean {
  return file.startsWith(`${root}/`) && file.endsWith('.api.ts');
}

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Read the routes from their types. The files are never executed, so finding
 * an operation cannot open a connection or need a credential.
 */
export function readRoutes(program: ts.Program, root: string): CatalogRoute[] {
  const checker = program.getTypeChecker();
  const routes: CatalogRoute[] = [];
  const problems: string[] = [];
  const label = (route: Pick<CatalogRoute, 'file' | 'name'>) =>
    `${route.file.slice(root.length + 1)} (${route.name})`;

  const typeOf = (type: ts.Type, key: string) => {
    const property = type.getProperty(key);
    return property && checker.getTypeOfSymbol(property);
  };
  const literal = (type: ts.Type | undefined) =>
    type?.isStringLiteral() || type?.isNumberLiteral() ? type.value : undefined;

  for (const file of program.getRootFileNames()) {
    if (!isRouteFile(root, file)) continue;
    const module = checker.getSymbolAtLocation(program.getSourceFile(file)!);
    let found = false;
    for (const exported of module ? checker.getExportsOfModule(module) : []) {
      const symbol =
        exported.flags & ts.SymbolFlags.Alias
          ? checker.getAliasedSymbol(exported)
          : exported;
      const { name } = exported;
      const type = checker.getTypeOfSymbol(symbol);
      if (
        symbol.flags & ts.SymbolFlags.Value &&
        type.flags & ts.TypeFlags.Any
      ) {
        found = true;
        problems.push(
          `${label({ file, name })} has no known type. Check its imports.`,
        );
        continue;
      }
      const endpoint = typeOf(type, 'endpoint');
      if (!endpoint || !type.getProperty('fetch')) continue;
      found = true;

      const id = literal(typeOf(endpoint, 'id'));
      const method = literal(typeOf(endpoint, 'method'));
      const path = literal(typeOf(endpoint, 'path'));
      const status = endpoint.getProperty('status')
        ? literal(typeOf(endpoint, 'status'))
        : 200;
      const errors = (typeOf(endpoint, 'errors')?.getProperties() ?? [])
        .map(
          (code) =>
            [code.name, literal(checker.getTypeOfSymbol(code))] as const,
        )
        .sort(([a], [b]) => byText(a, b));
      const access = typeOf(endpoint, 'protected');
      const shared = typeOf(endpoint, 'public');
      if (
        typeof id !== 'string' ||
        typeof method !== 'string' ||
        typeof path !== 'string' ||
        typeof status !== 'number' ||
        errors.some(([, value]) => typeof value !== 'number') ||
        // A lost literal must not list a protected operation as open.
        (access && checker.typeToString(access) !== 'true') ||
        (shared && checker.typeToString(shared) !== 'true')
      ) {
        problems.push(
          `${label({ file, name })} does not keep the literal values of its ` +
            'contract. Remove type annotations such as ApiRoute or ' +
            'EndpointDefinition, and write the values in defineEndpoint.',
        );
        continue;
      }
      try {
        pathKeys(path);
      } catch {
        problems.push(`${label({ file, name })} has an invalid path: ${path}`);
        continue;
      }
      routes.push({
        file,
        name,
        id,
        method,
        path,
        status,
        errors: Object.fromEntries(errors) as Record<string, number>,
        protected: access !== undefined,
        public: shared !== undefined,
      });
    }
    if (!found) {
      problems.push(
        `${file.slice(root.length + 1)} exports no route. Export the result ` +
          'of defineHandler, or rename the file.',
      );
    }
  }

  // The file system and the order of the exports must not change the output.
  routes.sort((a, b) => byText(a.file, b.file) || byText(a.name, b.name));
  problems.push(...findConflicts(routes, label));
  if (problems.length) throw new Error(problems.join('\n'));
  return routes;
}

/** Server module that imports every route. */
export function renderRegistry(
  routes: readonly CatalogRoute[],
  root: string,
): string {
  const used = new Set(['ApiRoute', 'apiRoutes']);
  const locals = new Map<CatalogRoute, string>();
  const imports = routes.map((route) => {
    const base = route.name === 'default' ? 'route' : route.name;
    let local = base;
    for (let n = 2; used.has(local); n += 1) local = `${base}_${n}`;
    used.add(local);
    locals.set(route, local);
    const binding = local === route.name ? local : `${route.name} as ${local}`;
    const from = route.file.slice(root.length + 1, -'.ts'.length);
    return `import { ${binding} } from './${from}';\n`;
  });
  const items = byId(routes).map((route) => `  ${locals.get(route)},\n`);
  return (
    '// Generated by neural-api. Do not edit. Server only.\n' +
    "import type { ApiRoute } from '@neuralangular/angular-api/server';\n" +
    imports.join('') +
    '\nexport const apiRoutes: readonly ApiRoute[] = [' +
    (items.length ? `\n${items.join('')}` : '') +
    '];\n'
  );
}

/** Public metadata: no source paths, schemas or code. */
export function renderCatalog(routes: readonly CatalogRoute[]): string {
  const operations = byId(routes).map(
    // The reserved words need another name.
    ({
      id,
      method,
      path,
      status,
      errors,
      protected: access,
      public: open,
    }) => ({
      id,
      method,
      path,
      status,
      errors,
      protected: access,
      public: open,
    }),
  );
  return JSON.stringify({ version: 1, operations }, null, 2) + '\n';
}

function byId(routes: readonly CatalogRoute[]): CatalogRoute[] {
  return [...routes].sort((a, b) => byText(a.id, b.id));
}
