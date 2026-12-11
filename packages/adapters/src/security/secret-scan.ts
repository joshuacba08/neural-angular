import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join, relative, resolve, sep } from 'node:path';
import { parseEnv } from 'node:util';

/**
 * Same value as `NEURAL_SERVER_ONLY_MARKER` in
 * `@neuralangular/angular-ssr/server`. The package tests check they match.
 */
export const NEURAL_SERVER_ONLY_MARKER = 'neural:server-only-module';

/** Names with this prefix are meant for the browser and are not scanned. */
export const NEURAL_PUBLIC_ENV_PREFIX = 'NEURAL_PUBLIC_';

export type NeuralSecretLeakKind =
  | 'env-value'
  | 'secret-pattern'
  | 'server-module'
  | 'sensitive-file';

export interface NeuralSecretLeak {
  /** Path relative to the scanned directory, with forward slashes. */
  readonly file: string;
  readonly kind: NeuralSecretLeakKind;
  /** What was found. Never contains the secret itself. */
  readonly detail: string;
}

export interface NeuralSecretScanOptions {
  /** Directory that will be served publicly, such as Angular's `browser/`. */
  root: string;
  /** Values to look for. Defaults to `.env` files in `cwd` merged with `process.env`. */
  env?: Readonly<Record<string, string | undefined>>;
  /** Extra variable names whose values are secret, whatever their name. */
  secretEnvNames?: readonly string[];
  /** Directory whose `.env` files are read when `env` is not given. Defaults to `process.cwd()`. */
  cwd?: string;
  /** Shorter values are ignored, to avoid matching ordinary words. Default 8. */
  minSecretLength?: number;
}

export interface NeuralSecretScanResult {
  readonly leaks: readonly NeuralSecretLeak[];
  readonly filesScanned: number;
  /** Names whose values were searched for. */
  readonly secretNames: readonly string[];
}

/** Variable names that look like credentials. */
const SECRET_NAME_PATTERN =
  /(?:^|_)(?:SECRET|TOKEN|PASSWORD|PASSWD|PASSPHRASE|PRIVATE|CREDENTIALS?|API_?KEY|ACCESS_?KEY|AUTH|DSN|CONNECTION_STRING|DATABASE_URL)(?:_|$)/i;

/** Formats of well-known credentials. Google browser keys are left out: they are public by design. */
const SECRET_PATTERNS: ReadonlyArray<{ id: string; pattern: RegExp }> = [
  {
    id: 'OpenAI or Anthropic API key',
    pattern: /\bsk-(?:proj-|svcacct-|admin-|ant-[a-z0-9]+-)?[A-Za-z0-9_-]{32,}/,
  },
  { id: 'AWS access key ID', pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  {
    id: 'GitHub token',
    pattern: /\b(?:gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{60,})\b/,
  },
  { id: 'Stripe secret key', pattern: /\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b/ },
  { id: 'Slack token', pattern: /\bxox[abprs]-[A-Za-z0-9-]{10,}/ },
  // Libraries that parse PEM contain the header alone, so require a key body.
  {
    id: 'private key',
    pattern:
      /-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----(?:\\[rn]|\s)*[A-Za-z0-9+/]{64}/,
  },
];

const TEXT_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.js',
  '.mjs',
  '.cjs',
  '.css',
  '.json',
  '.map',
  '.txt',
  '.xml',
  '.svg',
  '.webmanifest',
  '.csv',
  '.md',
]);

const METADATA_DIRECTORIES = new Set(['.git', '.vercel']);

const ENV_FILES = [
  '.env',
  '.env.local',
  '.env.production',
  '.env.production.local',
];

/**
 * Looks for secrets in a directory that will be served publicly:
 *
 * - values of secret environment variables, as text, base64 and URL-encoded;
 * - well-known credential formats, such as `sk-…` keys and private keys;
 * - the server-only marker, which means the browser imports
 *   `@neuralangular/angular-ssr/server`;
 * - files that should never be public, such as `.env` and `*.pem`.
 */
export function scanNeuralPublicOutput(
  options: NeuralSecretScanOptions,
): NeuralSecretScanResult {
  const root = resolve(options.root);
  if (!lstatSync(root, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`Secret scan root must be a directory: ${root}`);
  }
  const env = options.env ?? readNeuralBuildEnv(options.cwd);
  const minLength = options.minSecretLength ?? 8;
  const explicit = new Set(options.secretEnvNames ?? []);
  const secrets = collectSecrets(env, explicit, minLength);
  const leaks: NeuralSecretLeak[] = [];
  let filesScanned = 0;

  for (const entry of walk(root)) {
    const file = relative(root, entry.path).split(sep).join('/');
    if (entry.kind === 'symlink') {
      leaks.push({
        file,
        kind: 'sensitive-file',
        detail: 'symbolic link in public output',
      });
      continue;
    }
    const sensitive = sensitiveFileReason(file);
    if (sensitive) {
      leaks.push({ file, kind: 'sensitive-file', detail: sensitive });
    }
    if (entry.kind !== 'file') continue;

    filesScanned += 1;
    const bytes = readFileSync(entry.path);
    for (const secret of secrets) {
      const encoding = secret.needles.find((needle) =>
        bytes.includes(needle.bytes),
      );
      if (encoding) {
        leaks.push({
          file,
          kind: 'env-value',
          detail: `value of ${secret.name}${encoding.label}`,
        });
      }
    }

    if (!isTextFile(file)) continue;
    const text = bytes.toString('utf8');
    if (text.includes(NEURAL_SERVER_ONLY_MARKER)) {
      leaks.push({
        file,
        kind: 'server-module',
        detail: 'browser code imports @neuralangular/angular-ssr/server',
      });
    }
    for (const { id, pattern } of SECRET_PATTERNS) {
      if (pattern.test(text)) {
        leaks.push({ file, kind: 'secret-pattern', detail: id });
      }
    }
  }

  return {
    leaks,
    filesScanned,
    secretNames: secrets.map((secret) => secret.name),
  };
}

/** Runs {@link scanNeuralPublicOutput} and throws if it finds anything. */
export function assertNoNeuralSecretLeaks(
  options: NeuralSecretScanOptions,
): NeuralSecretScanResult {
  const result = scanNeuralPublicOutput(options);
  if (result.leaks.length > 0) {
    throw new Error(formatNeuralSecretLeaks(result.leaks));
  }
  return result;
}

export function formatNeuralSecretLeaks(
  leaks: readonly NeuralSecretLeak[],
): string {
  return [
    `Secret scan found ${leaks.length} problem(s) in public output:`,
    ...leaks.map((leak) => `- ${leak.file}: ${leak.detail}`),
    'Move this code or value to the server. Read secrets with defineNeuralServerEnv from @neuralangular/angular-ssr/server.',
  ].join('\n');
}

/**
 * The environment a build sees: `.env` files in `cwd`, overridden by
 * `process.env`. Does not change `process.env`.
 */
export function readNeuralBuildEnv(
  cwd = process.cwd(),
): Record<string, string | undefined> {
  const fromFiles: Record<string, string> = {};
  for (const name of ENV_FILES) {
    const path = join(cwd, name);
    if (existsSync(path)) {
      Object.assign(fromFiles, parseEnv(readFileSync(path, 'utf8')));
    }
  }
  return { ...fromFiles, ...process.env };
}

/** Whether a variable name looks like a credential. `NEURAL_PUBLIC_*` names never do. */
export function isNeuralSecretEnvName(name: string): boolean {
  return (
    !name.startsWith(NEURAL_PUBLIC_ENV_PREFIX) && SECRET_NAME_PATTERN.test(name)
  );
}

interface SecretNeedle {
  label: string;
  bytes: Buffer;
}

function collectSecrets(
  env: Readonly<Record<string, string | undefined>>,
  explicit: ReadonlySet<string>,
  minLength: number,
): Array<{ name: string; needles: SecretNeedle[] }> {
  const secrets: Array<{ name: string; needles: SecretNeedle[] }> = [];
  for (const [name, raw] of Object.entries(env)) {
    if (!explicit.has(name) && !isNeuralSecretEnvName(name)) continue;
    const value = raw?.trim();
    if (!value || value.length < minLength) continue;
    const variants = new Map<string, string>([
      ['', value],
      [' (base64)', Buffer.from(value).toString('base64').replace(/=+$/, '')],
      [' (base64url)', Buffer.from(value).toString('base64url')],
      [' (URL-encoded)', encodeURIComponent(value)],
      [' (JSON-escaped)', JSON.stringify(value).slice(1, -1)],
    ]);
    const seen = new Set<string>();
    const needles: SecretNeedle[] = [];
    for (const [label, variant] of variants) {
      if (seen.has(variant)) continue;
      seen.add(variant);
      needles.push({ label, bytes: Buffer.from(variant) });
    }
    secrets.push({ name, needles });
  }
  return secrets.sort((a, b) => a.name.localeCompare(b.name));
}

function sensitiveFileReason(file: string): string | undefined {
  const parts = file.split('/');
  const name = basename(file).toLowerCase();
  if (parts.some((part) => METADATA_DIRECTORIES.has(part))) {
    return 'repository or Vercel metadata in public output';
  }
  if (/^\.env(?:\..+)?$/.test(name) && name !== '.env.example') {
    return 'environment file in public output';
  }
  if (
    /\.(?:pem|key|p12|pfx)$/.test(name) ||
    /^id_(?:rsa|dsa|ecdsa|ed25519)/.test(name)
  ) {
    return 'key or certificate file in public output';
  }
  if (name === '.npmrc' || name === '.netrc') {
    return 'credential file in public output';
  }
  return undefined;
}

function isTextFile(file: string): boolean {
  const dot = file.lastIndexOf('.');
  return dot !== -1 && TEXT_EXTENSIONS.has(file.slice(dot).toLowerCase());
}

function* walk(
  dir: string,
): Generator<{ path: string; kind: 'file' | 'directory' | 'symlink' }> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      yield { path, kind: 'symlink' };
    } else if (entry.isDirectory()) {
      yield { path, kind: 'directory' };
      // Reported once as sensitive; their contents add nothing.
      if (!METADATA_DIRECTORIES.has(entry.name)) yield* walk(path);
    } else if (entry.isFile()) {
      yield { path, kind: 'file' };
    }
  }
}
