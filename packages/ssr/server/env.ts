/** Server environment: validation at startup and redacted secrets. */
import { registerNeuralSecretValue } from './redact.js';

/**
 * A string that appears in this entry's code. If it is in a browser bundle,
 * that bundle imports server-only code. Build scanners look for it.
 */
export const NEURAL_SERVER_ONLY_MARKER = 'neural:server-only-module';

/** Prefix of the names that may reach the browser. Secrets cannot use it. */
export const NEURAL_PUBLIC_ENV_PREFIX = 'NEURAL_PUBLIC_';

const REDACTED = '[redacted]';
const secretValues = new WeakMap<NeuralSecret, string>();

/**
 * Environment variable that asks {@link defineNeuralServerEnv} to append its
 * schema, never values, to a file. `neural-verify` uses it to learn which
 * variables are secrets and which formats they must have.
 */
export const NEURAL_VERIFY_SCHEMA_ENV = 'NEURAL_VERIFY_SCHEMA';

/** One variable of a schema, as written for `neural-verify`. Holds no value. */
export interface NeuralEnvVariableDescription {
  readonly name: string;
  readonly kind: 'string' | 'secret' | 'url' | 'integer' | 'boolean';
  readonly secret: boolean;
  readonly required: boolean;
  readonly hasDefault: boolean;
  readonly minLength?: number;
  readonly pattern?: { readonly source: string; readonly flags: string };
}

interface SpecMeta {
  kind: NeuralEnvVariableDescription['kind'];
  minLength?: number;
  pattern?: RegExp;
}

const specMeta = new WeakMap<object, SpecMeta>();

/**
 * A secret read from the server environment.
 *
 * Its value is not an own property, so spreading, `Object.keys`,
 * `structuredClone`, `JSON.stringify`, template interpolation, `String()` and
 * `console.log` print `[redacted]`. Call {@link NeuralSecret.reveal} only where
 * the value leaves for its destination, such as an `Authorization` header.
 */
export class NeuralSecret {
  readonly name: string;

  private constructor(name: string, value: string) {
    this.name = name;
    secretValues.set(this, value);
    registerNeuralSecretValue(value);
    Object.freeze(this);
  }

  /** @internal */
  static create(name: string, value: string): NeuralSecret {
    return new NeuralSecret(name, value);
  }

  /** Returns the plain value. Pass it straight to the API that needs it. */
  reveal(): string {
    const value = secretValues.get(this);
    if (value === undefined) {
      throw new Error('NeuralSecret.reveal() was called on a copy.');
    }
    return value;
  }

  toString(): string {
    return REDACTED;
  }

  toJSON(): string {
    return REDACTED;
  }

  [Symbol.toPrimitive](): string {
    return REDACTED;
  }

  [Symbol.for('nodejs.util.inspect.custom')](): string {
    return `NeuralSecret(${this.name}) ${REDACTED}`;
  }
}

export interface NeuralEnvIssue {
  readonly name: string;
  readonly message: string;
}

/** Thrown when the environment does not match its schema. Never holds values. */
export class NeuralServerEnvError extends Error {
  readonly issues: readonly NeuralEnvIssue[];

  constructor(issues: readonly NeuralEnvIssue[]) {
    super(
      `Invalid server environment:\n${issues
        .map((issue) => `- ${issue.name}: ${issue.message}`)
        .join('\n')}`,
    );
    this.name = 'NeuralServerEnvError';
    this.issues = Object.freeze([...issues]);
  }
}

export interface NeuralEnvSpec<T> {
  readonly secret: boolean;
  readonly required: boolean;
  readonly defaultValue?: string;
  /** Parses a present, trimmed, non-empty value. Throws a message without the value. */
  parse(raw: string, name: string): T;
  /** The variable may be missing. Its type becomes `T | undefined`. */
  optional(): NeuralEnvSpec<T | undefined>;
}

export interface NeuralEnvStringOptions {
  default?: string;
  minLength?: number;
  pattern?: RegExp;
  oneOf?: readonly string[];
}

export interface NeuralEnvSecretOptions {
  minLength?: number;
  pattern?: RegExp;
}

export interface NeuralEnvUrlOptions {
  default?: string;
  /** Default `['https:']`. */
  protocols?: readonly string[];
  /** Also accept `http:` for localhost, 127.0.0.1 and [::1], for local services. */
  allowLocalHttp?: boolean;
}

export interface NeuralEnvIntegerOptions {
  default?: number;
  min?: number;
  max?: number;
}

export interface NeuralEnvBooleanOptions {
  default?: boolean;
}

class EnvIssue extends Error {}

function createSpec<T>(
  parse: (raw: string, name: string) => T,
  options: {
    meta: SpecMeta;
    secret?: boolean;
    defaultValue?: string;
    required?: boolean;
  },
): NeuralEnvSpec<T> {
  const spec: NeuralEnvSpec<T> = {
    secret: options.secret ?? false,
    required: options.required ?? true,
    defaultValue: options.defaultValue,
    parse,
    optional: () =>
      createSpec<T | undefined>(parse, { ...options, required: false }),
  };
  specMeta.set(spec, options.meta);
  return Object.freeze(spec);
}

function checkLength(raw: string, minLength: number | undefined): void {
  if (minLength !== undefined && raw.length < minLength) {
    throw new EnvIssue(`must be at least ${minLength} characters long.`);
  }
}

function checkPattern(raw: string, pattern: RegExp | undefined): void {
  if (pattern) {
    // A global or sticky RegExp keeps lastIndex between calls.
    pattern.lastIndex = 0;
    if (!pattern.test(raw)) {
      throw new EnvIssue('does not match the expected format.');
    }
  }
}

/** Builders for {@link defineNeuralServerEnv} schemas. */
export const neuralEnv = Object.freeze({
  string(options: NeuralEnvStringOptions = {}): NeuralEnvSpec<string> {
    return createSpec(
      (raw) => {
        checkLength(raw, options.minLength);
        checkPattern(raw, options.pattern);
        if (options.oneOf && !options.oneOf.includes(raw)) {
          throw new EnvIssue(`must be one of ${options.oneOf.join(', ')}.`);
        }
        return raw;
      },
      {
        meta: {
          kind: 'string',
          minLength: options.minLength,
          pattern: options.pattern,
        },
        defaultValue: options.default,
      },
    );
  },

  /** A credential. The parsed value is a {@link NeuralSecret}. Secrets have no default. */
  secret(options: NeuralEnvSecretOptions = {}): NeuralEnvSpec<NeuralSecret> {
    return createSpec(
      (raw, name) => {
        if (/\s/.test(raw)) {
          throw new EnvIssue('must not contain whitespace.');
        }
        checkLength(raw, options.minLength);
        checkPattern(raw, options.pattern);
        return NeuralSecret.create(name, raw);
      },
      {
        meta: {
          kind: 'secret',
          minLength: options.minLength,
          pattern: options.pattern,
        },
        secret: true,
      },
    );
  },

  url(options: NeuralEnvUrlOptions = {}): NeuralEnvSpec<URL> {
    const protocols = options.protocols ?? ['https:'];
    return createSpec(
      (raw) => {
        let url: URL;
        try {
          url = new URL(raw);
        } catch {
          throw new EnvIssue('must be an absolute URL.');
        }
        const localHttp =
          options.allowLocalHttp === true &&
          url.protocol === 'http:' &&
          ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
        if (!protocols.includes(url.protocol) && !localHttp) {
          const names = protocols.map((protocol) => protocol.replace(/:$/, ''));
          throw new EnvIssue(`must use ${names.join(' or ')}.`);
        }
        if (url.username || url.password) {
          throw new EnvIssue(
            'must not contain credentials. Use a secret instead.',
          );
        }
        return url;
      },
      { meta: { kind: 'url' }, defaultValue: options.default },
    );
  },

  integer(options: NeuralEnvIntegerOptions = {}): NeuralEnvSpec<number> {
    return createSpec(
      (raw) => {
        if (!/^-?\d+$/.test(raw)) throw new EnvIssue('must be an integer.');
        const value = Number(raw);
        if (!Number.isSafeInteger(value)) {
          throw new EnvIssue('is outside the safe integer range.');
        }
        if (options.min !== undefined && value < options.min) {
          throw new EnvIssue(`must be at least ${options.min}.`);
        }
        if (options.max !== undefined && value > options.max) {
          throw new EnvIssue(`must be at most ${options.max}.`);
        }
        return value;
      },
      {
        meta: { kind: 'integer' },
        defaultValue:
          options.default === undefined ? undefined : String(options.default),
      },
    );
  },

  boolean(options: NeuralEnvBooleanOptions = {}): NeuralEnvSpec<boolean> {
    return createSpec(
      (raw) => {
        const value = raw.toLowerCase();
        if (['true', '1', 'yes'].includes(value)) return true;
        if (['false', '0', 'no'].includes(value)) return false;
        throw new EnvIssue('must be true, false, 1, 0, yes or no.');
      },
      {
        meta: { kind: 'boolean' },
        defaultValue:
          options.default === undefined ? undefined : String(options.default),
      },
    );
  },
});

export type NeuralServerEnvSchema = Record<string, NeuralEnvSpec<unknown>>;

export type NeuralServerEnv<S extends NeuralServerEnvSchema> = {
  readonly [K in keyof S]: S[K] extends NeuralEnvSpec<infer T> ? T : never;
};

export interface NeuralServerEnvOptions {
  /** Where to read values. Defaults to `process.env`. */
  source?: Readonly<Record<string, string | undefined>>;
}

/**
 * Reads and validates server environment variables once, at startup.
 *
 * - Throws {@link NeuralServerEnvError} listing every missing or invalid
 *   name. Messages never include values.
 * - Secrets become {@link NeuralSecret} and cannot use the `NEURAL_PUBLIC_`
 *   prefix.
 * - Throws if it runs in a browser.
 * - The result is frozen.
 * - When `NEURAL_VERIFY_SCHEMA` names a file, appends the schema to it, before
 *   validating. It writes names and formats, never values.
 */
export function defineNeuralServerEnv<S extends NeuralServerEnvSchema>(
  schema: S,
  options: NeuralServerEnvOptions = {},
): NeuralServerEnv<S> {
  assertNeuralServerOnly();
  writeSchemaForVerify(schema);
  const source = options.source ?? readProcessEnv();
  const issues: NeuralEnvIssue[] = [];
  const env: Record<string, unknown> = {};

  for (const [name, spec] of Object.entries(schema)) {
    if (!/^[A-Z][A-Z0-9_]*$/.test(name)) {
      issues.push({
        name,
        message: 'names must be upper case letters, digits and underscores.',
      });
      continue;
    }
    if (spec.secret && name.startsWith(NEURAL_PUBLIC_ENV_PREFIX)) {
      issues.push({
        name,
        message: `secrets cannot use the ${NEURAL_PUBLIC_ENV_PREFIX} prefix.`,
      });
      continue;
    }

    const present = source[name]?.trim();
    const raw = present ? present : spec.defaultValue;
    if (raw === undefined) {
      if (spec.required) issues.push({ name, message: 'is required.' });
      env[name] = undefined;
      continue;
    }

    try {
      env[name] = spec.parse(raw, name);
    } catch (error) {
      issues.push({
        name,
        message:
          error instanceof EnvIssue ? error.message : 'could not be parsed.',
      });
    }
  }

  if (issues.length > 0) {
    throw new NeuralServerEnvError(issues);
  }

  return Object.freeze(env) as NeuralServerEnv<S>;
}

/** Throws if this code runs in a browser. Use it at the top of server-only modules. */
export function assertNeuralServerOnly(
  moduleName = '@neuralangular/angular-ssr/server',
): void {
  if (isBrowserRuntime()) {
    throw new Error(
      `[${NEURAL_SERVER_ONLY_MARKER}] ${moduleName} was loaded in the browser. ` +
        'Import server-only code from server.ts or API handlers only.',
    );
  }
}

function isBrowserRuntime(): boolean {
  const scope = globalThis as Record<string, unknown>;
  // A browser window is its own global scope. Node may polyfill a `window`
  // object, but it is never globalThis.
  return scope['window'] === globalThis || 'importScripts' in scope;
}

function readProcessEnv(): Readonly<Record<string, string | undefined>> {
  const processLike = (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process;
  if (!processLike?.env) {
    throw new Error(
      'defineNeuralServerEnv needs process.env or an explicit source.',
    );
  }
  return processLike.env;
}

/** Describes a schema without values. */
export function describeNeuralServerEnv(
  schema: NeuralServerEnvSchema,
): NeuralEnvVariableDescription[] {
  return Object.entries(schema).map(([name, spec]) => {
    const meta = specMeta.get(spec) ?? {
      kind: spec.secret ? 'secret' : 'string',
    };
    return {
      name,
      kind: meta.kind,
      secret: spec.secret,
      required: spec.required,
      hasDefault: spec.defaultValue !== undefined,
      ...(meta.minLength === undefined ? {} : { minLength: meta.minLength }),
      ...(meta.pattern
        ? {
            pattern: {
              source: meta.pattern.source,
              flags: meta.pattern.flags.replace(/[gy]/g, ''),
            },
          }
        : {}),
    };
  });
}

function writeSchemaForVerify(schema: NeuralServerEnvSchema): void {
  const processLike = (
    globalThis as {
      process?: {
        env?: Record<string, string | undefined>;
        getBuiltinModule?: (id: string) => unknown;
      };
    }
  ).process;
  const file = processLike?.env?.[NEURAL_VERIFY_SCHEMA_ENV];
  if (!file) return;
  // Loaded on demand, so this entry has no static Node.js imports.
  const fs = processLike?.getBuiltinModule?.('node:fs') as
    | { appendFileSync(path: string, data: string): void }
    | undefined;
  if (!fs) {
    throw new Error(
      `${NEURAL_VERIFY_SCHEMA_ENV} needs Node.js 22.3 or later (process.getBuiltinModule).`,
    );
  }
  fs.appendFileSync(
    file,
    `${JSON.stringify({ variables: describeNeuralServerEnv(schema) })}\n`,
  );
}
