import {
  inject,
  InjectionToken,
  makeEnvironmentProviders,
  REQUEST,
  type EnvironmentProviders,
} from '@angular/core';
import { resolveRequestLocale } from './request-locale.js';

export interface NeuralRequestDomain {
  readonly hosts: readonly string[];
  readonly locales: readonly string[];
  readonly canonicalOrigin?: string;
}

type DomainSettings = Omit<NeuralRequestDomain, 'hosts'>;
export type NeuralRequestDomains = ReadonlyMap<string, DomainSettings>;

/** Build once at bootstrap. Each alias shares the same immutable site settings. */
export function defineNeuralRequestDomains(
  sites: readonly NeuralRequestDomain[],
): NeuralRequestDomains {
  const domains = new Map<string, DomainSettings>();
  for (const site of sites) {
    if (!site.hosts.length || !site.locales.length) {
      throw new Error(
        'Neural SSR domains require at least one host and locale.',
      );
    }
    const settings = Object.freeze({
      locales: Object.freeze(Intl.getCanonicalLocales([...site.locales])),
      canonicalOrigin:
        site.canonicalOrigin === undefined
          ? undefined
          : normalizeAndValidateCanonicalOrigin(site.canonicalOrigin),
    });
    for (const entry of site.hosts) {
      const host = normalizeAndValidateHost(entry);
      if (domains.has(host))
        throw new Error(`Duplicate Neural SSR domain host "${host}".`);
      domains.set(host, settings);
    }
  }
  return domains;
}

export interface NeuralRequestContext {
  id: string;
  url: URL;
  origin: string;
  host: string;
  protocol: 'http:' | 'https:';
  locale?: string;
  trustedProxy: boolean;
}

export type NeuralProxyHeader =
  | 'x-forwarded-host'
  | 'x-forwarded-proto'
  | 'x-forwarded-port';

export type NeuralProxyTrust =
  | false
  | true
  | {
      headers: NeuralProxyHeader[];
      trustedHops?: number;
    };

export interface NeuralRequestContextOptions {
  request: Request;
  allowedHosts?: readonly string[];
  domains?: NeuralRequestDomains;
  trustProxyHeaders?: NeuralProxyTrust;
  canonicalOrigin?: string;
  locale?: string;
  requestId?: string;
}

export type NeuralRequestContextFactoryOptions = Omit<
  NeuralRequestContextOptions,
  'request'
>;

export type NeuralRequestContextOptionsFactory = (
  request: Request,
) => NeuralRequestContextFactoryOptions;

export type NeuralRequestContextOptionsSource =
  | NeuralRequestContextFactoryOptions
  | NeuralRequestContextOptionsFactory;

export const NEURAL_REQUEST_CONTEXT =
  new InjectionToken<NeuralRequestContext | null>('NEURAL_REQUEST_CONTEXT', {
    factory: () => null,
  });

export function createNeuralRequestContext(
  options: NeuralRequestContextOptions,
): NeuralRequestContext {
  const url = new URL(options.request.url);
  const proxyPolicy = normalizeProxyTrust(options.trustProxyHeaders);
  const forwardedHost = readTrustedProxyHeader(
    options.request,
    'x-forwarded-host',
    proxyPolicy,
  );
  const forwardedProto = readTrustedProxyHeader(
    options.request,
    'x-forwarded-proto',
    proxyPolicy,
  );
  const forwardedPort = readTrustedProxyHeader(
    options.request,
    'x-forwarded-port',
    proxyPolicy,
  );
  const directHost = normalizeAndValidateHost(url.host);
  const authority =
    forwardedHost ?? (forwardedPort ? url.hostname : directHost);
  const host = normalizeAndValidateHost(
    withForwardedPort(authority, forwardedPort),
  );
  const protocol = normalizeProtocol(forwardedProto ?? url.protocol);

  const { hostname, port } = parseHostAndPort(host);
  const defaultPort = protocol === 'https:' ? '443' : '80';
  const hostKeys =
    port && port !== defaultPort
      ? [host]
      : [`${hostname}:${defaultPort}`, hostname];
  assertAllowedHost(hostKeys, options.allowedHosts);

  const domain = hostKeys.map((key) => options.domains?.get(key)).find(Boolean);
  if (options.domains && !domain) {
    throw new Error(`Host "${host}" is not configured as a Neural SSR domain.`);
  }
  const canonicalOrigin = domain?.canonicalOrigin ?? options.canonicalOrigin;
  const origin = canonicalOrigin
    ? normalizeAndValidateCanonicalOrigin(canonicalOrigin)
    : `${protocol}//${port === defaultPort ? hostname : host}`;

  return {
    id: options.requestId ?? createRequestId(options.request),
    url,
    origin,
    host,
    protocol,
    locale: resolveRequestLocale(
      options.request.headers.get('accept-language'),
      domain?.locales,
      options.locale,
    ),
    trustedProxy: proxyPolicy.enabled,
  };
}

export function provideNeuralRequestContext(
  context: NeuralRequestContext | null,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: NEURAL_REQUEST_CONTEXT,
      useValue: context,
    },
  ]);
}

export function provideNeuralRequestContextFactory(
  source: NeuralRequestContextOptionsSource = {},
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: NEURAL_REQUEST_CONTEXT,
      useFactory: () => {
        const request = inject(REQUEST, { optional: true });
        if (!request) {
          return null;
        }

        const options = typeof source === 'function' ? source(request) : source;
        return createNeuralRequestContext({ ...options, request });
      },
    },
  ]);
}

export function injectNeuralRequestContext(): NeuralRequestContext | null {
  return inject(NEURAL_REQUEST_CONTEXT);
}

export function injectRequiredNeuralRequestContext(): NeuralRequestContext {
  const context = injectNeuralRequestContext();

  if (!context) {
    throw new Error(
      'NEURAL_REQUEST_CONTEXT is only available during server rendering.',
    );
  }

  return context;
}

interface NormalizedProxyTrust {
  enabled: boolean;
  headers: Set<NeuralProxyHeader>;
  trustedHops?: number;
}

function normalizeProxyTrust(
  trust: NeuralProxyTrust | undefined,
): NormalizedProxyTrust {
  if (!trust) {
    return { enabled: false, headers: new Set() };
  }

  if (trust === true) {
    return {
      enabled: true,
      headers: new Set([
        'x-forwarded-host',
        'x-forwarded-proto',
        'x-forwarded-port',
      ]),
    };
  }

  if (
    typeof trust.trustedHops === 'number' &&
    (!Number.isInteger(trust.trustedHops) || trust.trustedHops < 1)
  ) {
    throw new Error(
      'Neural SSR trusted proxy hops must be a positive integer.',
    );
  }

  return {
    enabled: true,
    headers: new Set(trust.headers),
    trustedHops: trust.trustedHops,
  };
}

function readTrustedProxyHeader(
  request: Request,
  header: NeuralProxyHeader,
  policy: NormalizedProxyTrust,
): string | undefined {
  if (!policy.enabled || !policy.headers.has(header)) {
    return undefined;
  }

  const value = request.headers.get(header);
  if (!value) {
    return undefined;
  }

  assertHeaderValueIsSafe(value, header);
  const values = value.split(',').map((entry) => entry.trim());

  if (values.includes('')) {
    throw new Error(
      `Neural SSR proxy header "${header}" contains an empty hop.`,
    );
  }

  if (values.length > 1 && !policy.trustedHops) {
    throw new Error(
      `Neural SSR proxy header "${header}" contains multiple values without trustedHops.`,
    );
  }

  const index = policy.trustedHops ? values.length - policy.trustedHops : 0;
  if (index < 0 || index >= values.length) {
    throw new Error(
      `Neural SSR proxy header "${header}" does not contain enough trusted hops.`,
    );
  }

  return values[index];
}

function assertHeaderValueIsSafe(value: string, name: string): void {
  if (/[\r\n\0]/.test(value)) {
    throw new Error(
      `Neural SSR proxy header "${name}" contains invalid control characters.`,
    );
  }
}

function withForwardedPort(host: string, port: string | undefined): string {
  if (!port) {
    return host;
  }

  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    return end === -1 || host.slice(end + 1).includes(':')
      ? host
      : `${host}:${port}`;
  }

  return host.includes(':') ? host : `${host}:${port}`;
}

function normalizeAndValidateCanonicalOrigin(origin: string): string {
  if (/[\r\n\0]/.test(origin)) {
    throw new Error(
      'Neural SSR canonicalOrigin contains invalid control characters.',
    );
  }

  const parsed = new URL(origin);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Neural SSR canonicalOrigin must use http or https.');
  }

  if (
    parsed.username ||
    parsed.password ||
    parsed.pathname !== '/' ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error(
      'Neural SSR canonicalOrigin must be an origin without credentials, path, query or fragment.',
    );
  }

  return `${parsed.protocol}//${normalizeAndValidateHost(parsed.host)}`;
}

function normalizeProtocol(protocol: string): 'http:' | 'https:' {
  if (/[\r\n\0]/.test(protocol)) {
    throw new Error('Neural SSR protocol contains invalid control characters.');
  }

  const normalized = protocol.endsWith(':')
    ? protocol.toLowerCase()
    : `${protocol.toLowerCase()}:`;
  if (normalized !== 'http:' && normalized !== 'https:') {
    throw new Error('Neural SSR protocol must be http or https.');
  }

  return normalized;
}

export function normalizeAndValidateHost(host: string): string {
  const normalized = host.trim().toLowerCase();

  if (!normalized) {
    throw new Error('Neural SSR host cannot be empty.');
  }

  if (normalized.length > 253) {
    throw new Error('Neural SSR host exceeds the maximum length.');
  }

  if (/[\r\n\0]/.test(normalized)) {
    throw new Error('Neural SSR host contains invalid control characters.');
  }

  if (/[\s/@]/.test(normalized)) {
    throw new Error('Neural SSR host contains invalid characters.');
  }

  if (normalized.includes('://')) {
    throw new Error('Neural SSR host must not include a protocol.');
  }

  if (normalized.endsWith('.')) {
    throw new Error('Neural SSR host must not include a trailing dot.');
  }

  const parsed = parseHostAndPort(normalized);
  // Request.url uses ASCII for internationalized domains. Apply the same
  // conversion to configured names and trusted forwarded hostnames.
  let hostname = parsed.hostname;
  if (/[^\x00-\x7f]/.test(hostname)) {
    if (/[\\?#%]/.test(hostname))
      throw new Error('Neural SSR host contains invalid characters.');
    hostname = new URL(`http://${hostname}`).hostname;
  }
  validateHostname(hostname);
  const authority = parsed.port ? `${hostname}:${parsed.port}` : hostname;
  if (authority.length > 253) {
    throw new Error('Neural SSR host exceeds the maximum length.');
  }
  return authority;
}

function parseHostAndPort(host: string): { hostname: string; port?: string } {
  if (host.startsWith('[')) {
    const end = host.indexOf(']');
    if (end === -1) {
      throw new Error('Neural SSR IPv6 host is missing a closing bracket.');
    }

    const hostname = host.slice(0, end + 1);
    const rest = host.slice(end + 1);
    if (rest && !rest.startsWith(':')) {
      throw new Error(
        'Neural SSR IPv6 host contains invalid trailing content.',
      );
    }

    return { hostname, port: rest ? validatePort(rest.slice(1)) : undefined };
  }

  const colonCount = (host.match(/:/g) ?? []).length;
  if (colonCount > 1) {
    throw new Error('Neural SSR IPv6 hosts must be bracketed.');
  }

  if (colonCount === 1) {
    const [hostname, port] = host.split(':');
    return { hostname, port: validatePort(port) };
  }

  return { hostname: host };
}

function validateHostname(hostname: string): void {
  if (hostname.startsWith('[') && hostname.endsWith(']')) {
    const value = hostname.slice(1, -1);
    if (!/^[0-9a-f:.]+$/i.test(value) || !value.includes(':')) {
      throw new Error('Neural SSR IPv6 host is invalid.');
    }
    return;
  }

  if (!/^[a-z0-9.-]+$/.test(hostname)) {
    throw new Error('Neural SSR hostname contains invalid characters.');
  }

  if (
    hostname
      .split('.')
      .some(
        (label) =>
          !label ||
          label.length > 63 ||
          label.startsWith('-') ||
          label.endsWith('-'),
      )
  ) {
    throw new Error('Neural SSR hostname is invalid.');
  }
}

function validatePort(port: string): string {
  if (!/^\d+$/.test(port)) {
    throw new Error('Neural SSR port is invalid.');
  }

  const value = Number(port);
  if (value < 1 || value > 65535) {
    throw new Error('Neural SSR port is out of range.');
  }

  return String(value);
}

function assertAllowedHost(
  hostKeys: string[],
  allowedHosts: readonly string[] | undefined,
): void {
  if (!allowedHosts || allowedHosts.length === 0) {
    return;
  }

  const normalizedAllowedHosts = allowedHosts.map((allowedHost) =>
    normalizeAndValidateHost(allowedHost),
  );

  if (!hostKeys.some((host) => normalizedAllowedHosts.includes(host))) {
    throw new Error(`Host "${hostKeys[0]}" is not allowed by Neural SSR.`);
  }
}

function createRequestId(request: Request): string {
  const random = globalThis.crypto?.randomUUID?.();
  return random ?? `req_${hashString(request.url).toString(36)}`;
}

function hashString(value: string): number {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 33) ^ value.charCodeAt(index);
  }
  return hash >>> 0;
}
