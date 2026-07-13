import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, parse, resolve } from 'node:path';

export interface NeuralVercelBuildOptions {
  inputPath: string;
  outputPath?: string;
  handler?: string;
  maxDuration?: number;
  memory?: number;
  regions?: readonly string[];
}

export interface NeuralVercelBuildResult {
  inputPath: string;
  outputPath: string;
  functionPath: string;
  staticPath: string;
}

export function buildNeuralVercelOutput(
  options: NeuralVercelBuildOptions,
): NeuralVercelBuildResult {
  const inputPath = resolveRequiredPath(options.inputPath, 'inputPath');
  const outputPath = resolve(options.outputPath ?? '.vercel/output');
  const browserPath = resolve(inputPath, 'browser');
  const serverPath = resolve(inputPath, 'server');
  const handler = options.handler ?? 'server.mjs';
  const handlerPath = resolve(serverPath, handler);

  assertDirectory(browserPath, 'Angular browser output');
  assertDirectory(serverPath, 'Angular server output');
  if (!existsSync(handlerPath)) {
    throw new Error(`Angular server handler was not found: ${handlerPath}`);
  }
  assertSafeOutputPath(outputPath, inputPath);
  assertPositiveInteger(options.maxDuration, 'maxDuration');
  assertPositiveInteger(options.memory, 'memory');

  rmSync(outputPath, { force: true, recursive: true });
  const staticPath = resolve(outputPath, 'static');
  const functionPath = resolve(outputPath, 'functions/ssr.func');
  mkdirSync(dirname(functionPath), { recursive: true });
  cpSync(browserPath, staticPath, { recursive: true });
  cpSync(serverPath, functionPath, { recursive: true });

  writeJson(resolve(functionPath, '.vc-config.json'), {
    runtime: 'nodejs22.x',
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
        src: '/.*\\.(?:css|js|mjs|woff2?)$',
        headers: {
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
        continue: true,
      },
      { handle: 'filesystem' },
      { src: '/.*', dest: '/ssr' },
    ],
  });

  return { inputPath, outputPath, functionPath, staticPath };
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
  if (!existsSync(path)) {
    throw new Error(`${label} was not found: ${path}`);
  }
}

function assertSafeOutputPath(outputPath: string, inputPath: string): void {
  const root = parse(outputPath).root;
  if (
    outputPath === root ||
    outputPath === resolve('.') ||
    outputPath === inputPath ||
    inputPath.startsWith(`${outputPath}\\`) ||
    inputPath.startsWith(`${outputPath}/`)
  ) {
    throw new Error(
      `Refusing to clean unsafe Vercel output path: ${outputPath}`,
    );
  }
  if (!isAbsolute(outputPath)) {
    throw new Error(
      'Neural Vercel outputPath must resolve to an absolute path.',
    );
  }
}

function assertPositiveInteger(value: number | undefined, name: string): void {
  if (value !== undefined && (!Number.isInteger(value) || value < 1)) {
    throw new Error(`Neural Vercel ${name} must be a positive integer.`);
  }
}

function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}
