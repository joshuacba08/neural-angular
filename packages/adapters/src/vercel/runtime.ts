import type { NeuralServerRuntimeOptions } from '@neuralangular/angular-ssr';

export interface NeuralVercelEnvironment {
  readonly NEURAL_ALLOWED_HOSTS?: string;
  readonly NEURAL_CANONICAL_ORIGIN?: string;
  readonly VERCEL?: string;
  readonly VERCEL_PROJECT_PRODUCTION_URL?: string;
  readonly VERCEL_URL?: string;
}

export interface NeuralVercelRuntimeOverrides extends Omit<
  NeuralServerRuntimeOptions,
  'allowedHosts' | 'canonicalOrigin' | 'trustProxyHeaders'
> {
  allowedHosts?: readonly string[];
  canonicalOrigin?: string;
}

export function createNeuralVercelRuntimeOptions(
  environment: NeuralVercelEnvironment = process.env,
  overrides: NeuralVercelRuntimeOverrides = {},
): NeuralServerRuntimeOptions {
  const configuredHosts = [
    ...parseHosts(environment.NEURAL_ALLOWED_HOSTS),
    ...normalizeHostList(overrides.allowedHosts ?? []),
  ];
  const allowedHosts = overrides.domains
    ? unique(
        configuredHosts.length
          ? configuredHosts
          : [...overrides.domains.keys()],
      )
    : unique([
        ...configuredHosts,
        normalizeHost(environment.VERCEL_URL),
        normalizeHost(environment.VERCEL_PROJECT_PRODUCTION_URL),
      ]);
  const canonicalOrigin =
    overrides.canonicalOrigin ??
    normalizeOrigin(environment.NEURAL_CANONICAL_ORIGIN) ??
    (overrides.domains
      ? undefined
      : toHttpsOrigin(environment.VERCEL_PROJECT_PRODUCTION_URL));

  return {
    ...overrides,
    allowedHosts: allowedHosts.length > 0 ? allowedHosts : undefined,
    canonicalOrigin,
    trustProxyHeaders: environment.VERCEL
      ? { headers: ['x-forwarded-host', 'x-forwarded-proto'] }
      : false,
  };
}

function parseHosts(value: string | undefined): string[] {
  return value ? normalizeHostList(value.split(',')) : [];
}

function normalizeHostList(values: readonly string[]): string[] {
  return values
    .map((value) => normalizeHost(value))
    .filter((value): value is string => Boolean(value));
}

function normalizeHost(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }

  if (trimmed.includes('://')) {
    return new URL(trimmed).host.toLowerCase();
  }

  return trimmed.replace(/^\/\//, '').replace(/\/$/, '').toLowerCase();
}

function normalizeOrigin(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = new URL(value.trim());
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('NEURAL_CANONICAL_ORIGIN must use http or https.');
  }
  if (
    parsed.username ||
    parsed.password ||
    parsed.pathname !== '/' ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error('NEURAL_CANONICAL_ORIGIN must be an origin only.');
  }

  return parsed.origin;
}

function toHttpsOrigin(value: string | undefined): string | undefined {
  const host = normalizeHost(value);
  return host ? `https://${host}` : undefined;
}

function unique(values: Array<string | undefined>): string[] {
  return [
    ...new Set(values.filter((value): value is string => Boolean(value))),
  ];
}
