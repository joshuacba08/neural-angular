import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import type { NeuralVerifyApiRequest, NeuralVerifyCheckId } from './config.js';
import {
  neuralApiProbes,
  neuralPathMatches,
  neuralPathSpecificity,
  type NeuralExchange,
  type NeuralProbeRequest,
} from './probe.js';

/** One operation of the `api.catalog.json` that `neural-api` writes. */
export interface NeuralCatalogOperation {
  readonly id: string;
  readonly method: string;
  readonly path: string;
  readonly status: number;
  readonly errors: Readonly<Record<string, number>>;
  readonly protected: boolean;
  readonly public: boolean;
}

export interface NeuralVerifyOperation {
  readonly id: string;
  readonly method: string;
  readonly path: string;
  /**
   * `checked`: a success was received and its data matches the contract.
   * `partial`: something was checked, and `reason` says what was not.
   * `omitted`: nothing was requested for it, and `reason` says why.
   */
  readonly status: 'checked' | 'partial' | 'omitted' | 'failed';
  readonly reason?: string;
}

/** The part of a contract that this needs, with a Standard Schema. */
interface Contract {
  readonly id: string;
  readonly method: string;
  readonly path: string;
  readonly response?: {
    readonly '~standard': { validate(value: unknown): unknown };
  };
}

export interface NeuralCatalog {
  readonly operations: readonly NeuralCatalogOperation[];
  readonly contracts: ReadonlyMap<string, Contract>;
  /** Reason by operation ID. */
  readonly skip: ReadonlyMap<string, string>;
}

export interface NeuralCatalogConfig {
  /** The `api.catalog.json` of the server. */
  path: string;
  /**
   * Modules that export the contracts, to check the data of each answer.
   * Node imports them, so they must not need the server.
   */
  contracts?: string[];
  /** Operations that are never requested, with the reason. */
  skip?: Array<{ id: string; reason: string }>;
}

/** Endpoints to request, and the operation that each one belongs to. */
export interface NeuralApiTarget {
  readonly api: NeuralVerifyApiRequest;
  readonly operation?: NeuralCatalogOperation;
  /** False for a request that only comes from the catalog. */
  readonly configured: boolean;
  readonly probes: readonly NeuralProbeRequest[];
}

const READS = new Set(['GET', 'HEAD']);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export async function loadNeuralCatalog(
  root: string,
  config: NeuralCatalogConfig,
): Promise<NeuralCatalog> {
  const file = resolve(root, config.path);
  if (!existsSync(file)) throw new Error(`API catalog not found: ${file}`);
  let catalog: unknown;
  try {
    catalog = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    throw new Error(`${file} is not valid JSON.`);
  }
  if (!isRecord(catalog) || catalog['version'] !== 1) {
    throw new Error(
      `${file} is not a version 1 API catalog. Use matching versions of neural-api and neural-verify.`,
    );
  }
  const { operations } = catalog;
  if (!Array.isArray(operations) || !operations.every(isOperation)) {
    throw new Error(
      `${file} has an incomplete operation. Run neural-api again.`,
    );
  }
  const byId = new Map(operations.map((item) => [item.id, item]));
  const skip = new Map<string, string>();
  for (const { id, reason } of config.skip ?? []) {
    // A misspelled ID would leave the operation without its exception.
    if (!byId.has(id)) {
      throw new Error(`"catalog.skip" names ${id}, which is not in ${file}.`);
    }
    skip.set(id, reason);
  }
  const contracts = new Map<string, Contract>();
  for (const contract of await importContracts(root, config.contracts ?? [])) {
    const operation = byId.get(contract.id);
    if (!operation) continue;
    if (
      operation.method !== contract.method ||
      operation.path !== contract.path
    ) {
      throw new Error(
        `${contract.id} is not the same in its contract and in ${file}. Run neural-api again.`,
      );
    }
    contracts.set(contract.id, contract);
  }
  return { operations, contracts, skip };
}

function isOperation(value: unknown): value is NeuralCatalogOperation {
  return (
    isRecord(value) &&
    ['id', 'method', 'path'].every((key) => typeof value[key] === 'string') &&
    typeof value['status'] === 'number' &&
    isRecord(value['errors']) &&
    typeof value['protected'] === 'boolean' &&
    typeof value['public'] === 'boolean'
  );
}

async function importContracts(
  root: string,
  files: readonly string[],
): Promise<Contract[]> {
  if (files.length === 0) return [];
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
  try {
    const found: Contract[] = [];
    for (const file of files) {
      const path = resolve(root, file);
      let module: Record<string, unknown>;
      try {
        module = (await import(pathToFileURL(path).href)) as typeof module;
      } catch (error) {
        throw new Error(
          `Could not import the contracts of ${path}: ${(error as Error).message}`,
          { cause: error },
        );
      }
      const contracts = Object.values(module).filter(isContract);
      if (contracts.length === 0) {
        throw new Error(`${path} exports no contract.`);
      }
      found.push(...contracts);
    }
    return found;
  } finally {
    hooks.deregister();
  }
}

function isContract(value: unknown): value is Contract {
  return (
    isRecord(value) &&
    ['id', 'method', 'path'].every((key) => typeof value[key] === 'string') &&
    (value['response'] !== undefined || value['status'] === 204)
  );
}

/**
 * The configured requests, plus the operations that can be requested without
 * a sample: reads without parameters, and protected reads without identity.
 * A write is only sent when the configuration has a sample of it.
 */
export function neuralApiTargets(
  configured: readonly NeuralVerifyApiRequest[],
  catalog: NeuralCatalog | undefined,
): NeuralApiTarget[] {
  if (!catalog) {
    return configured.map((api) => ({
      api,
      configured: true,
      probes: neuralApiProbes(api),
    }));
  }
  const targets: NeuralApiTarget[] = [];
  const sampled = new Set<string>();
  for (const entry of configured) {
    const operation = findOperation(
      catalog,
      entry.method?.toUpperCase() ?? 'GET',
      entry.path,
    );
    if (!operation) {
      targets.push({
        api: entry,
        configured: true,
        probes: withoutOtherOperations(catalog, neuralApiProbes(entry)),
      });
      continue;
    }
    if (catalog.skip.has(operation.id)) continue;
    // The catalog decides who may store the answer, not the sample.
    const api = { ...entry, cache: cacheOf(operation) };
    const probes = withoutOtherOperations(catalog, neuralApiProbes(api));
    if (operation.protected && !sampled.has(operation.id)) {
      probes.unshift(anonymousProbe(operation, entry));
    }
    sampled.add(operation.id);
    targets.push({ api, operation, configured: true, probes });
  }
  for (const operation of catalog.operations) {
    if (
      sampled.has(operation.id) ||
      catalog.skip.has(operation.id) ||
      !READS.has(operation.method) ||
      (!operation.protected && operation.path.includes(':'))
    ) {
      continue;
    }
    const api = {
      method: operation.method,
      path: operation.path.replace(/:[^/]+/g, 'neural-verify'),
      cache: cacheOf(operation),
    };
    targets.push({
      api,
      operation,
      configured: false,
      probes: operation.protected
        ? [anonymousProbe(operation, api)]
        : // Another method could be a write that nobody asked for.
          neuralApiProbes(api).filter(({ probe }) => probe !== 'wrong-method'),
    });
  }
  return targets;
}

const cacheOf = (operation: NeuralCatalogOperation) =>
  operation.public ? ('public' as const) : undefined;

/** The most specific operation that owns this method and URL. */
function findOperation(
  catalog: NeuralCatalog,
  method: string,
  path: string,
): NeuralCatalogOperation | undefined {
  return catalog.operations
    .filter(
      (operation) =>
        operation.method === method && neuralPathMatches(operation.path, path),
    )
    .sort(
      (a, b) => neuralPathSpecificity(b.path) - neuralPathSpecificity(a.path),
    )[0];
}

/** Drops the wrong-method request when that method is an operation too. */
function withoutOtherOperations(
  catalog: NeuralCatalog,
  probes: readonly NeuralProbeRequest[],
): NeuralProbeRequest[] {
  return probes.filter(
    ({ probe, method, path }) =>
      probe !== 'wrong-method' || !findOperation(catalog, method, path),
  );
}

/** The same request without any header of the sample, such as its cookie. */
function anonymousProbe(
  { method }: NeuralCatalogOperation,
  { path, body }: NeuralVerifyApiRequest,
): NeuralProbeRequest {
  return {
    probe: 'anonymous',
    label: `${method} ${path} (no credentials)`,
    method,
    path,
    ...(body !== undefined && {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  };
}

/** Evaluates `api.contract`, `api.access` and `api.coverage`. */
export async function evaluateNeuralOperations(
  catalog: NeuralCatalog,
  exchanges: readonly NeuralExchange[],
  add: (id: NeuralVerifyCheckId, target: string, message: string) => void,
): Promise<NeuralVerifyOperation[]> {
  const results: NeuralVerifyOperation[] = [];
  for (const operation of catalog.operations) {
    const { id, method, path } = operation;
    const name = `${id} (${method} ${path})`;
    const contract = catalog.contracts.get(id);
    const own = exchanges.filter((item) => item.operation === operation);
    let failed = false;
    let succeeded = false;
    const fail = (
      check: NeuralVerifyCheckId,
      message: string,
      label: string,
    ) => {
      failed = true;
      add(check, name, `${label}: ${message}`);
    };

    for (const exchange of own) {
      const { probe, status, label, api } = exchange;
      const answered = status === null ? 'no response' : `answered ${status}`;
      if (probe === 'anonymous') {
        if (status !== 401) {
          fail('api.access', `${answered} instead of 401`, label);
        }
        continue;
      }
      if (probe !== 'valid') continue;
      if (operation.protected && status === 401 && !api?.headers) continue;
      if (status === operation.status) {
        succeeded = true;
        const problem = await dataProblem(operation, contract, exchange);
        if (problem) fail('api.contract', problem, label);
      } else if (status === 400 && !exchange.configured) {
        // Requested without a sample, and it needs a query.
        continue;
      } else if (!isDeclaredError(operation, exchange)) {
        fail(
          'api.contract',
          `${answered} instead of ${operation.status} or a declared error`,
          label,
        );
      }
    }

    const skipped = catalog.skip.get(id);
    const missing =
      skipped ?? whatIsMissing(operation, own, succeeded, !!contract);
    if (missing && skipped === undefined && !failed) {
      add('api.coverage', name, missing);
    }
    results.push({
      id,
      method,
      path,
      status: failed
        ? 'failed'
        : !missing
          ? 'checked'
          : succeeded || own.some(({ probe }) => probe === 'anonymous')
            ? 'partial'
            : 'omitted',
      ...(missing && { reason: missing }),
    });
  }
  return results;
}

function whatIsMissing(
  operation: NeuralCatalogOperation,
  own: readonly NeuralExchange[],
  succeeded: boolean,
  hasContract: boolean,
): string | undefined {
  if (succeeded) {
    // A HEAD or a 204 has no data.
    return hasContract ||
      operation.method === 'HEAD' ||
      operation.status === 204
      ? undefined
      : 'its data was not checked; add its module to "catalog.contracts"';
  }
  if (operation.protected) {
    return READS.has(operation.method) || own.length > 0
      ? 'only the 401 was checked; add a sample with the headers of a test user to "api"'
      : 'a write is never sent without a sample; add one with the headers of a test user to "api"';
  }
  if (!READS.has(operation.method)) {
    return own.length > 0
      ? 'no sample got a success'
      : 'a write is never sent without a sample; add one to "api"';
  }
  if (own.some(({ configured }) => configured))
    return 'no sample got a success';
  return own.length > 0
    ? 'its query needs a sample; add one to "api"'
    : 'its path needs a sample; add one to "api"';
}

function parseBody(exchange: NeuralExchange): unknown {
  try {
    return JSON.parse(exchange.body.toString('utf8'));
  } catch {
    return undefined;
  }
}

function isDeclaredError(
  operation: NeuralCatalogOperation,
  exchange: NeuralExchange,
): boolean {
  const body = parseBody(exchange);
  const error = isRecord(body) ? body['error'] : undefined;
  const code = isRecord(error) ? error['code'] : undefined;
  return (
    typeof code === 'string' &&
    Object.hasOwn(operation.errors, code) &&
    operation.errors[code] === exchange.status
  );
}

/** Names the fields. The report never has their values. */
async function dataProblem(
  operation: NeuralCatalogOperation,
  contract: Contract | undefined,
  exchange: NeuralExchange,
): Promise<string | undefined> {
  // HTTP gives a 204 and a HEAD no body.
  if (operation.status === 204 || operation.method === 'HEAD') return undefined;
  const value = parseBody(exchange);
  if (value === undefined) return 'the body is not JSON';
  if (!contract?.response) return undefined;
  let result: unknown;
  try {
    result = await contract.response['~standard'].validate(
      structuredClone(value),
    );
  } catch {
    return 'the schema of the contract threw an error';
  }
  const issues = isRecord(result) ? result['issues'] : undefined;
  if (Array.isArray(issues)) {
    const fields = new Set(issues.map(fieldOf));
    return `the data does not match the contract at ${[...fields].join(', ')}`;
  }
  // The client refuses it too: unknown fields would be lost without notice.
  return isRecord(result) && isDeepStrictEqual(result['value'], value)
    ? undefined
    : 'the schema of the contract changes the data, for example by dropping fields';
}

function fieldOf(issue: unknown): string {
  const path =
    isRecord(issue) && Array.isArray(issue['path']) ? issue['path'] : [];
  return (
    path.map((part) => String(isRecord(part) ? part['key'] : part)).join('.') ||
    'its root'
  );
}
