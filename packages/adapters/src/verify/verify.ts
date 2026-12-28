import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseEnv } from 'node:util';
import {
  isNeuralSecretEnvName,
  readNeuralBuildEnv,
  scanNeuralPublicOutput,
} from '../security/secret-scan.js';
import {
  createNeuralCanary,
  neuralCanaryFromValue,
  NeuralCanarySearch,
  type NeuralCanary,
} from './canary.js';
import {
  evaluateNeuralOperations,
  loadNeuralCatalog,
  neuralApiTargets,
  type NeuralVerifyOperation,
} from './catalog.js';
import {
  loadNeuralVerifyConfig,
  NEURAL_VERIFY_CHECKS,
  neuralVerifyConfigRoot,
  type NeuralVerifyCheckId,
  type NeuralVerifyConfig,
} from './config.js';
import { evaluateNeuralHttpChecks } from './http-checks.js';
import {
  NEURAL_VERIFY_FOREIGN_HOST,
  neuralPageLinks,
  neuralPathMatches,
  neuralPathSpecificity,
  sendNeuralProbe,
  type NeuralExchange,
} from './probe.js';
import {
  findFreeNeuralPort,
  NeuralServerProcess,
  runNeuralCommand,
} from './runner.js';

/** Same name as `NEURAL_VERIFY_SCHEMA_ENV` in `@neuralangular/angular-ssr/server`. */
const SCHEMA_ENV = 'NEURAL_VERIFY_SCHEMA';
const MISSING_ROUTE = '/__neural-verify/missing-page';
const HOSTILE_HOST_PAGES = 5;

export interface NeuralVerifyOptions {
  /** Project root: where `.env` files and `neural.verify.json` are read. Default `process.cwd()`. */
  cwd?: string;
  /** Build output with `browser/` and `server/`. Overrides the config. */
  project?: string;
  /** Config file path, or the config itself. Default `neural.verify.json` in `cwd`, if present. */
  config?: string | NeuralVerifyConfig;
  /** Command that starts the server. Overrides the config. */
  start?: string;
  /** Command that builds the app with canary values. Overrides the config. */
  build?: string;
  /** More variables to treat as secrets. */
  secretEnv?: readonly string[];
  /** Fixed canary values. */
  canaries?: Readonly<Record<string, string>>;
  /** Environment the server starts from, before secrets are replaced. Default: `.env` files merged with `process.env`. */
  env?: Readonly<Record<string, string | undefined>>;
  /** Fail on warnings too. */
  strict?: boolean;
  /** Progress messages. They never contain secret or canary values. */
  log?: (message: string) => void;
}

export type NeuralVerifyStatus =
  | 'passed'
  | 'failed'
  | 'warning'
  | 'skipped'
  | 'ignored';

export interface NeuralVerifyFinding {
  /** A file, request or output stream. */
  readonly target: string;
  /** What was found. Never contains a value. */
  readonly message: string;
}

export interface NeuralVerifyCheckResult {
  readonly id: NeuralVerifyCheckId;
  readonly threats: string;
  readonly severity: 'error' | 'warning';
  readonly title: string;
  readonly status: NeuralVerifyStatus;
  readonly summary: string;
  readonly findings: readonly NeuralVerifyFinding[];
  /** Why a check was ignored or skipped. */
  readonly reason?: string;
}

export interface NeuralVerifySecret {
  readonly name: string;
  readonly source: 'schema' | 'env-file' | 'config';
  readonly required: boolean;
  /** Declared with `defineNeuralServerEnv`. */
  readonly declared: boolean;
}

export interface NeuralVerifyResult {
  readonly ok: boolean;
  readonly project: string;
  readonly checks: readonly NeuralVerifyCheckResult[];
  readonly secrets: readonly NeuralVerifySecret[];
  readonly skippedSecrets: ReadonlyArray<{ name: string; reason: string }>;
  readonly pages: ReadonlyArray<{ path: string; status: number | null }>;
  readonly requests: ReadonlyArray<{ request: string; status: number | null }>;
  /** Every operation of the catalog. Absent without one. */
  readonly operations?: readonly NeuralVerifyOperation[];
  /** Routes with parameters or wildcards that no configured path covers. */
  readonly skippedRoutes: readonly string[];
  readonly warnings: readonly string[];
  readonly builtWithCanaries: boolean;
}

/** The verifier could not run: no build, a server that does not start, no valid canary. */
export class NeuralVerifyError extends Error {
  override name = 'NeuralVerifyError';
}

interface SchemaVariable {
  name: string;
  secret: boolean;
  required: boolean;
  minLength?: number;
  pattern?: { source: string; flags: string };
}

/**
 * Runs the built app with canary secrets and checks everything a browser
 * could receive, and the server's own output, for them.
 */
export async function runNeuralVerify(
  options: NeuralVerifyOptions = {},
): Promise<NeuralVerifyResult> {
  const log = options.log ?? (() => undefined);
  const cwd = resolve(options.cwd ?? process.cwd());
  const loaded =
    typeof options.config === 'object'
      ? { config: options.config, path: undefined }
      : loadNeuralVerifyConfig(cwd, options.config);
  const config = loaded.config;
  const root = neuralVerifyConfigRoot(cwd, loaded.path);

  const build = options.build ?? config.build;
  const project = resolveProject(
    root,
    options.project ?? config.project,
    Boolean(build),
  );
  const browserDir = join(project, 'browser');
  const serverEntry = join(project, 'server', 'server.mjs');
  const start = options.start ?? config.start;
  const startTimeoutMs = config.startTimeoutMs ?? 30_000;
  const baseEnv = { ...(options.env ?? readNeuralBuildEnv(root)) };
  delete baseEnv[SCHEMA_ENV];
  if (build) {
    // Discovery must run the current code, so build it first, without any
    // secret. A second build with the canaries follows.
    log(`Building without secrets: ${build}`);
    const result = await runNeuralCommand(
      build,
      root,
      withoutSecrets(baseEnv, new Set()),
    );
    if (result.code !== 0) {
      throw new NeuralVerifyError(
        `The build failed with exit code ${result.code}:\n${tail(result.output)}`,
      );
    }
  }
  if (!start && !existsSync(serverEntry)) {
    throw new NeuralVerifyError(
      `No server at ${serverEntry}. Build the app first, or pass --start.`,
    );
  }
  const warnings: string[] = [];
  const scratch = mkdtempSync(join(tmpdir(), 'neural-verify-'));
  const skipped = new Map(
    (config.secrets?.skip ?? []).map((entry) => [entry.name, entry.reason]),
  );

  try {
    // 1. Discover the schema with every secret removed. A declared secret
    // whose name does not look secret is only known afterwards, so a second
    // run removes it too.
    log('Discovering the server environment...');
    let schema: SchemaVariable[] = [];
    let discoveryState: 'ready' | 'exited' | 'timeout' = 'exited';
    let discoveryOutput = '';
    let discoveryWarning = '';
    let removed = new Set<string>();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const schemaFile = join(scratch, `schema-${attempt}.jsonl`);
      const discovery = await startServer({
        start,
        serverEntry,
        root,
        env: {
          ...withoutSecrets(baseEnv, removed),
          [SCHEMA_ENV]: schemaFile,
        },
      });
      discoveryState = await discovery.server.waitUntilReady(
        discovery.url,
        startTimeoutMs,
      );
      await discovery.server.stop();
      discoveryOutput = discovery.server.output().stderr.toString('utf8');
      schema = readSchema(schemaFile);
      const missed = schema.filter(
        (variable) =>
          variable.secret &&
          !removed.has(variable.name) &&
          !isNeuralSecretEnvName(variable.name) &&
          baseEnv[variable.name]?.trim(),
      );
      if (missed.length === 0) break;
      removed = new Set([
        ...removed,
        ...missed.map((variable) => variable.name),
      ]);
    }

    if (schema.length === 0 && discoveryState !== 'ready') {
      // Without a schema the canaries ignore the app's formats, and
      // config.startup cannot tell a missing secret from a crash.
      const reason = discoveryOutput
        .split('\n')
        .map((line) => line.trim())
        .find((line) => /^(?:[A-Z]\w*)?Error\b.*:/.test(line))
        ?.slice(0, 200);
      discoveryWarning = `The server ${discoveryState === 'exited' ? 'exited' : 'did not answer'} during discovery without reporting a schema${
        reason ? `: ${reason}` : ''
      }. Canaries ignore the app's formats.`;
      warnings.push(discoveryWarning);
    }

    // 2. Decide which variables are secrets.
    const secrets = new Map<string, NeuralVerifySecret & SchemaVariable>();
    for (const variable of schema) {
      if (!variable.secret) continue;
      secrets.set(variable.name, {
        ...variable,
        source: 'schema',
        declared: true,
      });
    }
    const declared = new Set(schema.map((variable) => variable.name));
    for (const name of envFileNames(root)) {
      if (declared.has(name) || secrets.has(name)) continue;
      if (!isNeuralSecretEnvName(name)) continue;
      secrets.set(name, {
        name,
        secret: true,
        required: false,
        source: 'env-file',
        declared: false,
      });
      if (schema.length > 0) {
        warnings.push(
          `${name} looks secret but is not declared with defineNeuralServerEnv. Declaring it adds redaction and startup checks.`,
        );
      }
    }
    for (const name of [
      ...(config.secrets?.extra ?? []),
      ...(options.secretEnv ?? []),
      ...Object.keys(config.secrets?.canary ?? {}),
      ...Object.keys(options.canaries ?? {}),
    ]) {
      if (secrets.has(name)) continue;
      secrets.set(name, {
        name,
        secret: true,
        required: false,
        source: 'config',
        declared: declared.has(name),
      });
    }
    for (const name of skipped.keys()) secrets.delete(name);

    // 3. Create canaries that pass the app's validation.
    const fixed = { ...config.secrets?.canary, ...options.canaries };
    const canaries: NeuralCanary[] = [];
    for (const secret of secrets.values()) {
      try {
        canaries.push(
          fixed[secret.name] !== undefined
            ? neuralCanaryFromValue(secret.name, fixed[secret.name]!)
            : createNeuralCanary(
                secret.name,
                { minLength: secret.minLength, pattern: secret.pattern },
                baseEnv[secret.name],
              ),
        );
      } catch (error) {
        throw new NeuralVerifyError((error as Error).message);
      }
    }
    const search = new NeuralCanarySearch(canaries);
    const canaryEnv = Object.fromEntries(
      canaries.map((canary) => [canary.name, canary.value]),
    );
    const requestCanaries = [
      createNeuralCanary('Cookie'),
      createNeuralCanary('Authorization'),
    ];
    const requestSearch = new NeuralCanarySearch(requestCanaries);
    const runEnv = {
      ...withoutSecrets(
        baseEnv,
        new Set([...secrets.keys(), ...skipped.keys()]),
        new Set(
          schema
            .filter((variable) => !variable.secret)
            .map((variable) => variable.name),
        ),
      ),
      ...canaryEnv,
      NODE_ENV: 'production',
    };

    // 4. Optionally build with the canaries, so inlined values show up.
    if (build) {
      log(`Building with canary values: ${build}`);
      const result = await runNeuralCommand(build, root, runEnv);
      if (result.code !== 0) {
        throw new NeuralVerifyError(
          `The build failed with exit code ${result.code}:\n${tail(search.redact(result.output))}`,
        );
      }
    }

    // The build may have written it.
    const catalog = config.catalog
      ? await loadNeuralCatalog(root, config.catalog).catch((error: Error) => {
          throw new NeuralVerifyError(error.message, { cause: error });
        })
      : undefined;
    const targets = neuralApiTargets(config.api ?? [], catalog);

    // 5. Start the app with the canaries and probe it.
    log(`Starting the server with ${canaries.length} canary secret(s)...`);
    const run = await startServer({ start, serverEntry, root, env: runEnv });
    const exchanges: NeuralExchange[] = [];
    const pages: Array<{ path: string; status: number | null }> = [];
    const requests: Array<{ request: string; status: number | null }> = [];
    let skippedRoutes: string[] = [];
    try {
      const state = await run.server.waitUntilReady(run.url, startTimeoutMs);
      if (state !== 'ready') {
        const output = run.server.output();
        throw new NeuralVerifyError(
          `${discoveryWarning ? `${discoveryWarning}\n` : ''}The server ${state === 'exited' ? 'exited' : 'did not answer within ' + startTimeoutMs + ' ms'} while running with canary secrets. Its output:\n${tail(
            search.redact(
              `${output.stdout.toString()}\n${output.stderr.toString()}`,
            ),
          )}`,
        );
      }
      const manifest = await readManifestRoutes(project);
      const queue: string[] = [];
      for (const entry of manifest) {
        if (!/[:*]/.test(entry.route)) queue.push(entry.route);
      }
      queue.push(...(config.routes ?? []), MISSING_ROUTE);
      const maxPages = config.maxPages ?? 200;
      const visited = new Set<string>();

      log('Requesting pages and following their links...');
      while (queue.length > 0 && visited.size < maxPages) {
        const path = queue.shift()!;
        if (visited.has(path)) continue;
        visited.add(path);
        const exchange = await sendNeuralProbe(
          run.url,
          'page',
          {
            probe: 'page',
            label: `GET ${path}`,
            method: 'GET',
            path,
            headers: { accept: 'text/html' },
          },
          { declaredCacheControl: declaredCacheControl(manifest, path) },
        );
        exchanges.push(exchange);
        pages.push({ path, status: exchange.status });
        const type = exchange.headers['content-type'];
        if (path !== MISSING_ROUTE && String(type ?? '').includes('html')) {
          for (const link of neuralPageLinks(exchange.body.toString('utf8'))) {
            if (!visited.has(link)) queue.push(link);
          }
        }
      }

      log(
        `Requesting ${visited.size} page(s) with credentials and foreign hosts...`,
      );
      for (const path of visited) {
        exchanges.push(
          await sendNeuralProbe(run.url, 'page', {
            probe: 'reflection',
            label: `GET ${path} (with Cookie and Authorization)`,
            method: 'GET',
            path,
            headers: {
              accept: 'text/html',
              cookie: `neural_verify_session=${requestCanaries[0]!.value}`,
              authorization: `Bearer ${requestCanaries[1]!.value}`,
            },
          }),
        );
      }
      for (const path of [...visited].slice(0, HOSTILE_HOST_PAGES)) {
        exchanges.push(
          await sendNeuralProbe(run.url, 'page', {
            probe: 'foreign-host',
            label: `GET ${path} (Host: ${NEURAL_VERIFY_FOREIGN_HOST})`,
            method: 'GET',
            path,
            headers: { accept: 'text/html', host: NEURAL_VERIFY_FOREIGN_HOST },
          }),
          await sendNeuralProbe(run.url, 'page', {
            probe: 'forwarded-host',
            label: `GET ${path} (X-Forwarded-Host: ${NEURAL_VERIFY_FOREIGN_HOST})`,
            method: 'GET',
            path,
            headers: {
              accept: 'text/html',
              'x-forwarded-host': NEURAL_VERIFY_FOREIGN_HOST,
              'x-forwarded-proto': 'https',
            },
          }),
        );
      }

      log(`Checking ${targets.length} API endpoint(s)...`);
      for (const { probes, ...target } of targets) {
        for (const probe of probes) {
          const exchange = await sendNeuralProbe(run.url, 'api', probe, target);
          exchanges.push(exchange);
          requests.push({ request: probe.label, status: exchange.status });
        }
      }
      skippedRoutes = manifest
        .map((entry) => entry.route)
        .filter(
          (route) =>
            /[:*]/.test(route) &&
            ![...visited].some((path) => neuralPathMatches(route, path)),
        );
    } finally {
      await run.server.stop();
    }
    const output = run.server.output();

    // 6. Search.
    const checks = new Map<NeuralVerifyCheckId, NeuralVerifyFinding[]>(
      NEURAL_VERIFY_CHECKS.map((check) => [check.id, []]),
    );
    const add = (id: NeuralVerifyCheckId, target: string, message: string) =>
      checks.get(id)!.push({ target, message });

    if (existsSync(browserDir)) {
      const scan = scanNeuralPublicOutput({
        root: browserDir,
        env: { ...baseEnv, ...canaryEnv },
        secretEnvNames: [...secrets.keys()],
      });
      const reported = new Set<string>();
      for (const leak of scan.leaks) {
        reported.add(`${leak.file}\n${leak.detail.split(' ')[2] ?? ''}`);
        add('leak.static', leak.file, leak.detail);
      }
      for (const file of listFiles(browserDir)) {
        const relativePath = relative(browserDir, file).split(sep).join('/');
        for (const hit of search.find(readFileSync(file))) {
          if (reported.has(`${relativePath}\n${hit.name}`)) continue;
          add(
            'leak.static',
            relativePath,
            `value of ${hit.name}${hit.encoding}`,
          );
        }
      }
    } else {
      warnings.push(
        `No browser output at ${browserDir}; leak.static checked nothing.`,
      );
    }

    const serverPaths = serverPathNeedles(root, project);
    for (const exchange of exchanges) {
      const id = exchange.kind === 'page' ? 'leak.html' : 'leak.api';
      for (const hit of search.find(exchange.body)) {
        add(id, exchange.label, `${hit.name} in the body${hit.encoding}`);
      }
      for (const hit of search.find(exchange.headerText)) {
        add(id, exchange.label, `${hit.name} in a header${hit.encoding}`);
      }
      const text = exchange.body.toString('utf8');
      if (STACK_TRACE.test(text)) {
        add('leak.stack', exchange.label, 'the body contains a stack trace');
      } else if (serverPaths.some((path) => text.includes(path))) {
        add(
          'leak.stack',
          exchange.label,
          'the body contains a server file path',
        );
      }
    }

    for (const stream of ['stdout', 'stderr'] as const) {
      const lines = output[stream].toString('utf8').split('\n');
      const seen = new Set<string>();
      lines.forEach((line, index) => {
        for (const hit of search.find(line)) {
          if (seen.has(hit.name)) continue;
          seen.add(hit.name);
          add(
            'leak.logs',
            `${stream} line ${index + 1}`,
            `${hit.name}${hit.encoding}`,
          );
        }
      });
    }

    evaluateNeuralHttpChecks(
      exchanges,
      requestSearch,
      { expectHsts: config.expectHsts === true },
      add,
    );

    const operations =
      catalog &&
      (await evaluateNeuralOperations(catalog, exchanges, (id, target, text) =>
        // Field names come from the answer.
        add(id, target, search.redact(text)),
      ));

    const required = [...secrets.values()].filter(
      (secret) => secret.declared && secret.required,
    );
    let startupStatus:
      | { status: NeuralVerifyStatus; summary: string }
      | undefined;
    if (schema.length === 0) {
      startupStatus = {
        status: 'skipped',
        summary: 'the app does not use defineNeuralServerEnv',
      };
    } else if (required.length === 0) {
      startupStatus = { status: 'skipped', summary: 'no required secrets' };
    } else if (discoveryState === 'ready') {
      add(
        'config.startup',
        'startup',
        `the server answered requests without ${required.map((secret) => secret.name).join(', ')}`,
      );
    }

    // 7. Report.
    const ignored = new Map(
      (config.ignore ?? []).map((entry) => [entry.check, entry.reason]),
    );
    const unsafeApis = targets.filter(({ api }) =>
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(
        (api.method ?? 'GET').toUpperCase(),
      ),
    ).length;
    const counts = {
      pages: pages.length,
      requests: requests.length,
      responses: exchanges.length,
      apis: targets.length,
      unsafeApis,
      operations: operations?.length ?? 0,
      checked:
        operations?.filter(({ status }) => status === 'checked').length ?? 0,
      access: exchanges.filter(({ probe }) => probe === 'anonymous').length,
      privatePages: exchanges.filter(
        (exchange) =>
          exchange.probe === 'page' &&
          /\b(?:private|no-store)\b/i.test(exchange.declaredCacheControl ?? ''),
      ).length,
      hostPages: Math.min(pages.length, HOSTILE_HOST_PAGES),
      required: required.length,
    };
    const skipReasons: Partial<Record<NeuralVerifyCheckId, string>> = {};
    if (counts.apis === 0) {
      for (const id of ['leak.api', 'api.cache'] as const) {
        skipReasons[id] =
          'no API endpoints configured; add them to "api" in neural.verify.json';
      }
    }
    if (counts.unsafeApis === 0) {
      for (const id of [
        'api.origin',
        'api.body-limit',
        'api.rate-limit',
      ] as const) {
        skipReasons[id] = 'no POST, PUT, PATCH or DELETE endpoint configured';
      }
    }
    if (!catalog) {
      for (const id of [
        'api.contract',
        'api.access',
        'api.coverage',
      ] as const) {
        skipReasons[id] =
          'no API catalog; set "catalog" in neural.verify.json if the server uses typed contracts';
      }
    } else if (counts.access === 0) {
      skipReasons['api.access'] = 'no protected operation was requested';
    }
    if (config.expectHsts !== true) {
      skipReasons['headers.hsts'] =
        'the server runs over http here; set "expectHsts": true to check it';
    }
    const results: NeuralVerifyCheckResult[] = NEURAL_VERIFY_CHECKS.map(
      (check) => {
        const findings = checks.get(check.id)!;
        const base = {
          id: check.id,
          threats: check.threats,
          severity: check.severity,
          title: check.title,
        };
        if (ignored.has(check.id)) {
          return {
            ...base,
            status: 'ignored' as const,
            summary: `ignored${findings.length ? ` (${findings.length} finding(s))` : ''}`,
            findings,
            reason: ignored.get(check.id),
          };
        }
        if (check.id === 'config.startup' && startupStatus) {
          return { ...base, ...startupStatus, findings };
        }
        const skipReason = skipReasons[check.id];
        if (skipReason && findings.length === 0) {
          return {
            ...base,
            status: 'skipped' as const,
            summary: 'skipped',
            findings,
            reason: skipReason,
          };
        }
        return {
          ...base,
          status: findings.length
            ? check.severity === 'error'
              ? ('failed' as const)
              : ('warning' as const)
            : ('passed' as const),
          summary: summarize(check.id, counts),
          findings,
        };
      },
    );
    for (const route of skippedRoutes) {
      warnings.push(
        `${route} was not checked. Add a sample path to "routes" in neural.verify.json.`,
      );
    }
    if (canaries.length === 0) {
      warnings.push(
        'No secrets found: the leak checks had nothing to look for.',
      );
    }

    return {
      ok: results.every(
        (check) =>
          check.status !== 'failed' &&
          !(options.strict && check.status === 'warning'),
      ),
      project: relative(root, project).split(sep).join('/') || '.',
      checks: results,
      secrets: [...secrets.values()].map(
        ({ name, source, required, declared }) => ({
          name,
          source,
          required,
          declared,
        }),
      ),
      skippedSecrets: [...skipped].map(([name, reason]) => ({ name, reason })),
      pages,
      requests,
      ...(operations && { operations }),
      skippedRoutes,
      warnings,
      builtWithCanaries: Boolean(build),
    };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

const STACK_TRACE =
  /\bat (?:[^\s()"]+ )?\(?(?:file:\/\/\/?|\/|[A-Za-z]:[\\/]{1,2})[^\s()"]*:\d+:\d+\)?/;

function summarize(
  id: NeuralVerifyCheckId,
  counts: {
    pages: number;
    requests: number;
    responses: number;
    apis: number;
    unsafeApis: number;
    operations: number;
    checked: number;
    access: number;
    privatePages: number;
    hostPages: number;
    required: number;
  },
): string {
  switch (id) {
    case 'leak.static':
      return 'browser/ holds no secret or server-only code';
    case 'leak.html':
      return `${counts.pages} page(s), bodies and headers`;
    case 'leak.api':
      return `${counts.requests} request(s), including error paths`;
    case 'leak.logs':
      return 'server output holds no canary';
    case 'leak.stack':
      return `${counts.responses} response(s)`;
    case 'config.startup':
      return `refused to start without ${counts.required} required secret(s)`;
    case 'cache.private':
      return `${counts.privatePages} page(s) declared private`;
    case 'cache.cookie':
      return `${counts.responses} response(s)`;
    case 'cache.reflection':
      return `${counts.pages} page(s) requested with a Cookie and Authorization`;
    case 'host.poisoning':
      return `${counts.hostPages} page(s) with a foreign Host and X-Forwarded-Host`;
    case 'api.origin':
      return `${counts.unsafeApis} endpoint(s), foreign Origin and Sec-Fetch-Site`;
    case 'api.cache':
      return `${counts.apis} endpoint(s)`;
    case 'api.body-limit':
      return `${counts.unsafeApis} endpoint(s) refused a 2 MB body`;
    case 'api.rate-limit':
      return `${counts.unsafeApis} endpoint(s)`;
    case 'api.contract':
    case 'api.coverage':
      return `${counts.checked} of ${counts.operations} operation(s) checked with their data`;
    case 'api.access':
      return `${counts.access} protected operation(s) answered 401`;
    case 'headers.nosniff':
    case 'headers.hsts':
    case 'headers.powered-by':
      return `${counts.responses} response(s)`;
  }
}

async function startServer(options: {
  start?: string;
  serverEntry: string;
  root: string;
  env: Record<string, string | undefined>;
}): Promise<{ server: NeuralServerProcess; url: string }> {
  const port = await findFreeNeuralPort();
  const server = new NeuralServerProcess({
    command: options.start,
    entry: options.serverEntry,
    cwd: options.root,
    env: { ...options.env, PORT: String(port) },
  });
  return { server, url: `http://localhost:${port}` };
}

/**
 * Removes the given names and every name that looks secret, except names the
 * schema declares as not secret.
 */
function withoutSecrets(
  env: Readonly<Record<string, string | undefined>>,
  names: ReadonlySet<string>,
  keep: ReadonlySet<string> = new Set(),
): Record<string, string | undefined> {
  const result: Record<string, string | undefined> = {};
  for (const [name, value] of Object.entries(env)) {
    if (names.has(name)) continue;
    if (isNeuralSecretEnvName(name) && !keep.has(name)) continue;
    result[name] = value;
  }
  return result;
}

function readSchema(file: string): SchemaVariable[] {
  if (!existsSync(file)) return [];
  const variables = new Map<string, SchemaVariable>();
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const entry = JSON.parse(line) as { variables: SchemaVariable[] };
    for (const variable of entry.variables) {
      variables.set(variable.name, variable);
    }
  }
  return [...variables.values()];
}

function envFileNames(root: string): string[] {
  const names = new Set<string>();
  for (const file of [
    '.env.example',
    '.env',
    '.env.local',
    '.env.production',
    '.env.production.local',
  ]) {
    const path = join(root, file);
    if (!existsSync(path)) continue;
    for (const name of Object.keys(parseEnv(readFileSync(path, 'utf8')))) {
      names.add(name);
    }
  }
  return [...names];
}

function resolveProject(
  root: string,
  project: string | undefined,
  buildFirst: boolean,
): string {
  if (project) {
    const path = resolve(root, project);
    if (!existsSync(path) && !buildFirst) {
      throw new NeuralVerifyError(`Build output not found: ${path}`);
    }
    return path;
  }
  const found: string[] = [];
  const visit = (dir: string, depth: number) => {
    if (!existsSync(dir) || depth > 3) return;
    if (existsSync(join(dir, 'server', 'server.mjs'))) {
      found.push(dir);
      return;
    }
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) visit(join(dir, entry.name), depth + 1);
    }
  };
  visit(join(root, 'dist'), 0);
  if (found.length === 1) return found[0]!;
  throw new NeuralVerifyError(
    found.length === 0
      ? 'No build output with server/server.mjs under dist/. Build the app, or pass the output directory.'
      : `Several build outputs found; pass one: ${found
          .map((dir) => relative(root, dir))
          .join(', ')}`,
  );
}

interface ManifestRoute {
  route: string;
  cacheControl?: string;
}

async function readManifestRoutes(project: string): Promise<ManifestRoute[]> {
  const manifest = join(project, 'server', 'angular-app-manifest.mjs');
  if (!existsSync(manifest)) return [{ route: '/' }];
  const module = (await import(pathToFileURL(manifest).href)) as {
    default?: {
      routes?: Array<{ route?: string; headers?: Record<string, string> }>;
    };
  };
  const routes: ManifestRoute[] = [];
  for (const entry of module.default?.routes ?? []) {
    if (typeof entry.route !== 'string') continue;
    const cacheControl = Object.entries(entry.headers ?? {}).find(
      ([name]) => name.toLowerCase() === 'cache-control',
    )?.[1];
    routes.push({ route: entry.route, cacheControl });
  }
  return routes.length ? routes : [{ route: '/' }];
}

/** The Cache-Control the most specific matching route declares. */
function declaredCacheControl(
  manifest: readonly ManifestRoute[],
  path: string,
): string | undefined {
  const exact = manifest.find((entry) => entry.route === path);
  if (exact) return exact.cacheControl;
  const matches = manifest
    .filter((entry) => neuralPathMatches(entry.route, path))
    .sort(
      (a, b) => neuralPathSpecificity(b.route) - neuralPathSpecificity(a.route),
    );
  return matches[0]?.cacheControl;
}

function serverPathNeedles(root: string, project: string): string[] {
  const paths = new Set<string>();
  for (const path of [root, project]) {
    if (path.length < 4) continue;
    paths.add(path);
    paths.add(path.split(sep).join('/'));
    paths.add(JSON.stringify(path).slice(1, -1));
  }
  return [...paths];
}

function listFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isSymbolicLink()) return [];
    if (entry.isDirectory()) return listFiles(path);
    return statSync(path).isFile() ? [path] : [];
  });
}

function tail(text: string, lines = 30): string {
  return text.trim().split('\n').slice(-lines).join('\n');
}
