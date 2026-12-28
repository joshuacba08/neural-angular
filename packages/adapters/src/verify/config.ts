import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { NeuralCatalogConfig } from './catalog.js';

/** IDs of the checks `neural-verify` runs. */
export type NeuralVerifyCheckId =
  | 'leak.static'
  | 'leak.html'
  | 'leak.api'
  | 'leak.logs'
  | 'leak.stack'
  | 'config.startup'
  | 'cache.private'
  | 'cache.cookie'
  | 'cache.reflection'
  | 'host.poisoning'
  | 'api.origin'
  | 'api.cache'
  | 'api.body-limit'
  | 'api.rate-limit'
  | 'api.contract'
  | 'api.access'
  | 'api.coverage'
  | 'headers.nosniff'
  | 'headers.hsts'
  | 'headers.powered-by';

/** Errors fail the run. Warnings fail it only in strict mode. */
export type NeuralVerifySeverity = 'error' | 'warning';

export const NEURAL_VERIFY_CHECKS: ReadonlyArray<{
  id: NeuralVerifyCheckId;
  threats: string;
  severity: NeuralVerifySeverity;
  title: string;
}> = [
  {
    id: 'leak.static',
    threats: 'T1, T2, T7',
    severity: 'error',
    title: 'browser output holds no secret or server-only code',
  },
  {
    id: 'leak.html',
    threats: 'T3, T4',
    severity: 'error',
    title: 'pages and their headers',
  },
  {
    id: 'leak.api',
    threats: 'T5',
    severity: 'error',
    title: 'API responses, including errors',
  },
  {
    id: 'leak.logs',
    threats: 'T6',
    severity: 'error',
    title: 'server output is redacted',
  },
  {
    id: 'leak.stack',
    threats: 'T6',
    severity: 'error',
    title: 'responses hold no stack trace or server path',
  },
  {
    id: 'config.startup',
    threats: 'T8',
    severity: 'error',
    title: 'the server refuses to start without its required secrets',
  },
  {
    id: 'cache.private',
    threats: 'T12',
    severity: 'error',
    title: 'routes declared private are sent private',
  },
  {
    id: 'cache.cookie',
    threats: 'T12',
    severity: 'error',
    title: 'publicly cacheable responses set no cookie',
  },
  {
    id: 'cache.reflection',
    threats: 'T12',
    severity: 'error',
    title: "publicly cacheable responses do not echo the visitor's credentials",
  },
  {
    id: 'host.poisoning',
    threats: 'T14',
    severity: 'error',
    title: 'a foreign Host or X-Forwarded-Host is refused or ignored',
  },
  {
    id: 'api.origin',
    threats: 'T9',
    severity: 'error',
    title: 'cross-site requests to unsafe methods get 403',
  },
  {
    id: 'api.cache',
    threats: 'T12',
    severity: 'error',
    title: 'API responses are not shared by caches unless opted in',
  },
  {
    id: 'api.body-limit',
    threats: 'T11',
    severity: 'error',
    title: 'a 2 MB body is refused',
  },
  {
    id: 'api.rate-limit',
    threats: 'T10',
    severity: 'warning',
    title: 'unsafe methods send RateLimit headers',
  },
  {
    id: 'api.contract',
    threats: '-',
    severity: 'error',
    title: 'operations of the catalog answer as their contract says',
  },
  {
    id: 'api.access',
    threats: '-',
    severity: 'error',
    title: 'protected operations answer 401 without credentials',
  },
  {
    id: 'api.coverage',
    threats: '-',
    severity: 'warning',
    title: 'every operation of the catalog is checked',
  },
  {
    id: 'headers.nosniff',
    threats: '-',
    severity: 'warning',
    title: 'responses send X-Content-Type-Options: nosniff',
  },
  {
    id: 'headers.hsts',
    threats: '-',
    severity: 'warning',
    title: 'pages send Strict-Transport-Security',
  },
  {
    id: 'headers.powered-by',
    threats: '-',
    severity: 'warning',
    title: 'no X-Powered-By header',
  },
];

export interface NeuralVerifyApiRequest {
  path: string;
  /** Default `GET`. */
  method?: string;
  /** Sent as JSON. */
  body?: unknown;
  headers?: Record<string, string>;
  /** `"public"` when shared caches may store this endpoint's responses. */
  cache?: 'public';
}

/** The contents of `neural.verify.json`. Every field is optional. */
export interface NeuralVerifyConfig {
  /** Build output with `browser/` and `server/`, such as `dist/my-app`. */
  project?: string;
  /** Command that starts the server. Default `node <project>/server/server.mjs`. */
  start?: string;
  /** Command that builds the app. It runs twice: without secrets before discovery, then with the canary values, so values inlined at build time are found too. */
  build?: string;
  /** Paths to check besides the routes in Angular's manifest, such as samples of `/product/:id`. */
  routes?: string[];
  /** API endpoints. Angular's manifest does not list them. */
  api?: NeuralVerifyApiRequest[];
  /** The typed API of the server, to find and check its operations. */
  catalog?: NeuralCatalogConfig;
  secrets?: {
    /** More variables to treat as secrets. */
    extra?: string[];
    /** Fixed canary values, for formats the generator cannot satisfy. */
    canary?: Record<string, string>;
    /** Secrets to leave unset, with the reason. */
    skip?: Array<{ name: string; reason: string }>;
  };
  /** Checks to skip, with the reason. Both appear in the report. */
  ignore?: Array<{ check: NeuralVerifyCheckId; reason: string }>;
  /** Milliseconds to wait for the server. Default 30000. */
  startTimeoutMs?: number;
  /** Most pages to request, including those found by following links. Default 200. */
  maxPages?: number;
  /** Check `Strict-Transport-Security`. Off by default: the server runs over http here, and hosts such as Vercel add it. */
  expectHsts?: boolean;
}

export const NEURAL_VERIFY_CONFIG_FILE = 'neural.verify.json';

/** Reads and checks a config file. Relative paths stay relative to `cwd`. */
export function loadNeuralVerifyConfig(
  cwd: string,
  file?: string,
): { config: NeuralVerifyConfig; path?: string } {
  const path = resolve(cwd, file ?? NEURAL_VERIFY_CONFIG_FILE);
  if (!existsSync(path)) {
    if (file) throw new Error(`Config file not found: ${path}`);
    return { config: {} };
  }
  let config: unknown;
  try {
    config = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`${path} is not valid JSON: ${(error as Error).message}`);
  }
  validateConfig(config, path);
  return { config: config as NeuralVerifyConfig, path };
}

/** The directory relative paths in a config resolve against. */
export function neuralVerifyConfigRoot(
  cwd: string,
  path: string | undefined,
): string {
  return path ? dirname(path) : cwd;
}

function validateConfig(value: unknown, path: string): void {
  const fail = (message: string): never => {
    throw new Error(`${path}: ${message}`);
  };
  if (!isObject(value)) fail('must be a JSON object.');
  const config = value as Record<string, unknown>;
  const known = new Set([
    '$schema',
    'project',
    'start',
    'build',
    'routes',
    'api',
    'catalog',
    'secrets',
    'ignore',
    'startTimeoutMs',
    'maxPages',
    'expectHsts',
  ]);
  for (const key of Object.keys(config)) {
    if (!known.has(key)) fail(`unknown field "${key}".`);
  }
  for (const key of ['project', 'start', 'build']) {
    if (config[key] !== undefined && typeof config[key] !== 'string') {
      fail(`"${key}" must be a string.`);
    }
  }
  if (
    config['routes'] !== undefined &&
    (!Array.isArray(config['routes']) ||
      !config['routes'].every((route) => isPath(route)))
  ) {
    fail('"routes" must be an array of paths that start with "/".');
  }
  if (config['api'] !== undefined) {
    if (!Array.isArray(config['api'])) fail('"api" must be an array.');
    for (const entry of config['api'] as unknown[]) {
      if (!isObject(entry) || !isPath(entry['path'])) {
        fail('each "api" entry needs a "path" that starts with "/".');
      }
      const cache = (entry as Record<string, unknown>)['cache'];
      if (cache !== undefined && cache !== 'public') {
        fail('"cache" in an "api" entry can only be "public".');
      }
    }
  }
  const catalog = config['catalog'];
  if (catalog !== undefined) {
    if (!isObject(catalog) || typeof catalog['path'] !== 'string') {
      fail('"catalog" needs the "path" of an api.catalog.json.');
    }
    const {
      path: _,
      contracts = [],
      skip = [],
      ...unknown
    } = catalog as Record<string, unknown>;
    for (const key of Object.keys(unknown)) {
      fail(`unknown field "${key}" in "catalog".`);
    }
    if (
      !Array.isArray(contracts) ||
      !contracts.every((file) => typeof file === 'string')
    ) {
      fail('"catalog.contracts" must be an array of files.');
    }
    if (
      !Array.isArray(skip) ||
      !skip.every(
        (entry) =>
          isObject(entry) &&
          typeof entry['id'] === 'string' &&
          typeof entry['reason'] === 'string' &&
          entry['reason'].trim(),
      )
    ) {
      fail('each "catalog.skip" entry needs an "id" and a "reason".');
    }
  }
  const secrets = config['secrets'];
  if (secrets !== undefined && !isObject(secrets)) {
    fail('"secrets" must be an object.');
  }
  for (const skipped of ((secrets as Record<string, unknown> | undefined)?.[
    'skip'
  ] ?? []) as unknown[]) {
    if (!isObject(skipped) || !skipped['name'] || !skipped['reason']) {
      fail('each "secrets.skip" entry needs a "name" and a "reason".');
    }
  }
  const ids = new Set(NEURAL_VERIFY_CHECKS.map((check) => check.id));
  for (const ignored of (config['ignore'] ?? []) as unknown[]) {
    if (
      !isObject(ignored) ||
      typeof ignored['reason'] !== 'string' ||
      !ignored['reason']
    ) {
      fail('each "ignore" entry needs a "check" and a "reason".');
    }
    if (
      !ids.has(
        (ignored as Record<string, unknown>)['check'] as NeuralVerifyCheckId,
      )
    ) {
      fail(
        `unknown check "${String((ignored as Record<string, unknown>)['check'])}" in "ignore".`,
      );
    }
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPath(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('/');
}
