import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import {
  basename,
  dirname,
  isAbsolute,
  relative,
  resolve,
  sep,
} from 'node:path';
import {
  assertNoNeuralSecretLeaks,
  type NeuralSecretScanOptions,
} from '../security/secret-scan.js';

const nodeRuntimes = ['nodejs22.x', 'nodejs24.x', 'nodejs26.x'] as const;
export type NeuralVercelNodeRuntime = (typeof nodeRuntimes)[number];

export interface NeuralVercelBuildOptions {
  inputPath: string;
  outputPath?: string;
  handler?: string;
  runtime?: NeuralVercelNodeRuntime;
  maxDuration?: number | 'max';
  memory?: number;
  regions?: readonly string[];
  /**
   * Scans `browser/` before publishing it. On by default; the build fails if
   * a secret or server-only code is found. `false` skips the scan.
   */
  secretScan?: false | Omit<NeuralSecretScanOptions, 'root'>;
}

export interface NeuralVercelBuildResult {
  inputPath: string;
  outputPath: string;
  functionPath: string;
  staticPath: string;
}

export function parseNeuralVercelRuntime(
  value: string,
): NeuralVercelNodeRuntime {
  const runtime = nodeRuntimes.find((supported) => supported === value);
  if (!runtime) {
    throw new Error(
      `Expected a Vercel runtime of ${nodeRuntimes.join(', ')}. Received ${JSON.stringify(value)}.`,
    );
  }
  return runtime;
}

export function buildNeuralVercelOutput(
  options: NeuralVercelBuildOptions,
): NeuralVercelBuildResult {
  const inputPath = resolveRequiredPath(options.inputPath, 'inputPath');
  const outputPath = resolveRequiredPath(
    options.outputPath ?? '.vercel/output',
    'outputPath',
  );
  const browserPath = resolve(inputPath, 'browser');
  const serverPath = resolve(inputPath, 'server');
  const runtime = parseNeuralVercelRuntime(
    options.runtime === undefined ? 'nodejs22.x' : options.runtime,
  );
  const regions = normalizeRegions(options.regions);
  const handler = (options.handler ?? 'server.mjs')
    .replaceAll('\\', '/')
    .replace(/^\.\//, '');
  const handlerPath = resolve(serverPath, handler);

  assertDirectory(browserPath, 'Angular browser output');
  assertDirectory(serverPath, 'Angular server output');
  if (
    isAbsolute(handler) ||
    handler.includes(':') ||
    handler.split('/').some((part) => !part || part === '..' || part === '.')
  ) {
    throw new Error(
      'Angular server handler must be a relative path inside server/.',
    );
  }
  if (!statSync(handlerPath, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`Angular server handler was not found: ${handlerPath}`);
  }
  if (!containsPath(realpathSync(serverPath), realpathSync(handlerPath))) {
    throw new Error('Angular server handler resolves outside server/.');
  }
  assertSafeOutputPath(outputPath, inputPath);
  if (options.maxDuration !== 'max')
    assertPositiveInteger(options.maxDuration, 'maxDuration');
  assertPositiveInteger(options.memory, 'memory');
  if (options.secretScan !== false) {
    assertNoNeuralSecretLeaks({ ...options.secretScan, root: browserPath });
  }

  mkdirSync(dirname(outputPath), { recursive: true });
  const staging = mkdtempSync(resolve(dirname(outputPath), '.neural-vercel-'));
  const next = resolve(staging, 'next');
  const previous = resolve(staging, 'previous');
  try {
    writeOutput(next, browserPath, serverPath, handler, {
      ...options,
      runtime,
      regions,
    });
    if (existsSync(outputPath)) renameSync(outputPath, previous);
    try {
      renameSync(next, outputPath);
    } catch (error) {
      if (existsSync(previous)) renameSync(previous, outputPath);
      throw error;
    }
  } finally {
    // Preserve the previous build if restoring it also failed.
    if (!existsSync(previous) || !existsSync(next)) {
      rmSync(staging, { recursive: true, force: true });
    }
  }

  return {
    inputPath,
    outputPath,
    functionPath: resolve(outputPath, 'functions/ssr.func'),
    staticPath: resolve(outputPath, 'static'),
  };
}

function writeOutput(
  outputPath: string,
  browserPath: string,
  serverPath: string,
  handler: string,
  options: NeuralVercelBuildOptions & { runtime: NeuralVercelNodeRuntime },
): void {
  const staticPath = resolve(outputPath, 'static');
  const functionPath = resolve(outputPath, 'functions/ssr.func');
  mkdirSync(dirname(functionPath), { recursive: true });
  cpSync(browserPath, staticPath, { recursive: true });
  cpSync(serverPath, functionPath, { recursive: true });

  writeJson(resolve(functionPath, '.vc-config.json'), {
    runtime: options.runtime,
    handler,
    launcherType: 'Nodejs',
    shouldAddHelpers: true,
    shouldAddSourcemapSupport: true,
    ...(options.maxDuration ? { maxDuration: options.maxDuration } : {}),
    ...(options.memory ? { memory: options.memory } : {}),
    ...(options.regions?.length ? { regions: [...options.regions] } : {}),
  });
  writeJson(resolve(outputPath, 'config.json'), {
    version: 3,
    routes: [
      {
        src: '/.*(?:-[A-Z0-9]{8}|[.-][a-f0-9]{16,64})\\.(?:css|js|mjs|woff2?)$',
        headers: {
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
        continue: true,
      },
      { handle: 'filesystem' },
      { src: '/.*', dest: '/ssr' },
    ],
  });
}

export function readNeuralVercelBuildConfig(outputPath: string): unknown {
  return JSON.parse(
    readFileSync(resolve(outputPath, 'config.json'), 'utf8'),
  ) as unknown;
}

function resolveRequiredPath(value: string, name: string): string {
  if (!value?.trim()) {
    throw new Error(`Neural Vercel ${name} is required.`);
  }
  return resolve(value);
}

function assertDirectory(path: string, label: string): void {
  if (!statSync(path, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`${label} must be a directory: ${path}`);
  }
}

function containsPath(parent: string, child: string): boolean {
  const path = relative(parent, child);
  return !isAbsolute(path) && path !== '..' && !path.startsWith(`..${sep}`);
}

function resolvedDestination(path: string): string {
  if (existsSync(path)) return realpathSync(path);
  const parent = dirname(path);
  if (parent === path) throw new Error(`Invalid Vercel output path: ${path}`);
  return resolve(resolvedDestination(parent), basename(path));
}

function assertSafeOutputPath(outputPath: string, inputPath: string): void {
  const destination = resolvedDestination(outputPath);
  const existing = lstatSync(outputPath, { throwIfNoEntry: false });
  if (
    dirname(destination) === destination ||
    containsPath(destination, realpathSync('.')) ||
    containsPath(destination, realpathSync(inputPath)) ||
    containsPath(realpathSync(resolve(inputPath, 'browser')), destination) ||
    containsPath(realpathSync(resolve(inputPath, 'server')), destination) ||
    (existing && !existing.isDirectory())
  ) {
    throw new Error(
      `Refusing to clean unsafe Vercel output path: ${outputPath}`,
    );
  }
  if (existing && readdirSync(outputPath).length > 0) {
    const config = resolve(outputPath, 'config.json');
    if (
      !lstatSync(config, { throwIfNoEntry: false })?.isFile() ||
      (readNeuralVercelBuildConfig(outputPath) as { version?: unknown } | null)
        ?.version !== 3
    ) {
      throw new Error(
        `Refusing to replace a non-Vercel directory: ${outputPath}`,
      );
    }
  }
}

function assertPositiveInteger(value: number | undefined, name: string): void {
  if (value !== undefined && (!Number.isSafeInteger(value) || value < 1)) {
    throw new Error(`Neural Vercel ${name} must be a positive integer.`);
  }
}

function normalizeRegions(
  regions: readonly string[] | undefined,
): string[] | undefined {
  if (!regions?.length) return undefined;
  const names = regions.map((region) => region.trim());
  if (names.some((name) => !name || /[\s,]/.test(name))) {
    throw new Error(
      'Expected each Vercel region to be a non-empty identifier.',
    );
  }
  return [...new Set(names)];
}

function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, { flag: 'wx' });
}
