import { request as httpRequest } from 'node:http';
import type { NeuralCatalogOperation } from './catalog.js';
import type { NeuralVerifyApiRequest } from './config.js';

/** A host name the app must never trust or echo. */
export const NEURAL_VERIFY_FOREIGN_HOST = 'neural-verify-foreign.invalid';
export const NEURAL_VERIFY_FOREIGN_ORIGIN = `https://${NEURAL_VERIFY_FOREIGN_HOST}`;
const OVERSIZED_BODY_BYTES = 2 * 1024 * 1024;
const MAX_BODY_BYTES = 16 * 1024 * 1024;

export type NeuralProbe =
  | 'page'
  | 'reflection'
  | 'foreign-host'
  | 'forwarded-host'
  | 'valid'
  | 'anonymous'
  | 'malformed-query'
  | 'invalid-json'
  | 'oversized'
  | 'text-plain'
  | 'cross-site-origin'
  | 'cross-site-fetch'
  | 'wrong-method';

export interface NeuralProbeRequest {
  probe: NeuralProbe;
  label: string;
  method: string;
  path: string;
  headers?: Record<string, string>;
  body?: string | Buffer;
}

/** A request and what came back. `status` is null when no response arrived. */
export interface NeuralExchange {
  readonly kind: 'page' | 'api';
  readonly probe: NeuralProbe;
  readonly label: string;
  readonly method: string;
  readonly path: string;
  readonly status: number | null;
  /** Lower-case names; `set-cookie` keeps every value. */
  readonly headers: Readonly<Record<string, string | string[]>>;
  readonly headerText: string;
  readonly body: Buffer;
  /** The API entry from the config, for API exchanges. */
  readonly api?: NeuralVerifyApiRequest;
  /** The catalog operation that owns the request. */
  readonly operation?: NeuralCatalogOperation;
  /** False when no entry of the config asked for the request. */
  readonly configured?: boolean;
  /** `Cache-Control` that the route declares in Angular's manifest. */
  readonly declaredCacheControl?: string;
}

/** Sends a request with Node's HTTP client, which allows any `Host` header. */
export function sendNeuralProbe(
  baseUrl: string,
  kind: NeuralExchange['kind'],
  request: NeuralProbeRequest,
  extra: Pick<
    NeuralExchange,
    'api' | 'operation' | 'configured' | 'declaredCacheControl'
  > = {},
): Promise<NeuralExchange> {
  const url = new URL(request.path, baseUrl);
  const headers: Record<string, string> = {
    host: url.host,
    ...request.headers,
  };
  const body =
    typeof request.body === 'string' ? Buffer.from(request.body) : request.body;
  if (body) headers['content-length'] = String(body.length);

  return new Promise((resolve) => {
    let settled = false;
    const done = (
      status: number | null,
      responseHeaders: Record<string, string | string[]>,
      responseBody: Buffer,
    ) => {
      if (settled) return;
      settled = true;
      const lines: string[] = [];
      for (const [name, value] of Object.entries(responseHeaders)) {
        for (const item of Array.isArray(value) ? value : [value]) {
          lines.push(`${name}: ${item}`);
        }
      }
      resolve({
        kind,
        probe: request.probe,
        label: request.label,
        method: request.method,
        path: request.path,
        status,
        headers: responseHeaders,
        headerText: lines.join('\n'),
        body: responseBody,
        ...extra,
      });
    };

    const outgoing = httpRequest(
      {
        hostname: url.hostname,
        port: url.port,
        path: `${url.pathname}${url.search}`,
        method: request.method,
        headers,
        setHost: false,
        timeout: 20_000,
      },
      (response) => {
        const chunks: Buffer[] = [];
        let size = 0;
        response.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size <= MAX_BODY_BYTES) chunks.push(chunk);
        });
        const finish = () => {
          const collected: Record<string, string | string[]> = {};
          for (const [name, value] of Object.entries(response.headers)) {
            if (value !== undefined) collected[name] = value;
          }
          done(response.statusCode ?? null, collected, Buffer.concat(chunks));
        };
        response.on('end', finish);
        response.on('error', finish);
        response.on('aborted', finish);
      },
    );
    outgoing.on('timeout', () => outgoing.destroy());
    // A server may close the connection while an oversized body is sent.
    outgoing.on('error', () => done(null, {}, Buffer.alloc(0)));
    outgoing.end(body);
  });
}

/** The requests sent to one API endpoint: a valid one, then error paths. */
export function neuralApiProbes(
  api: NeuralVerifyApiRequest,
): NeuralProbeRequest[] {
  const method = (api.method ?? 'GET').toUpperCase();
  const base = `${method} ${api.path}`;
  const json = { 'content-type': 'application/json', ...api.headers };
  const body = api.body === undefined ? undefined : JSON.stringify(api.body);
  const valid: NeuralProbeRequest = {
    probe: 'valid',
    label: base,
    method,
    path: api.path,
    headers: body === undefined ? api.headers : json,
    body,
  };
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    return [
      valid,
      {
        probe: 'malformed-query',
        label: `${base} (malformed query)`,
        method,
        path: `${api.path}${api.path.includes('?') ? '&' : '?'}q=%E0%A4%A`,
        headers: api.headers,
      },
      {
        probe: 'wrong-method',
        label: `POST ${api.path} (wrong method)`,
        method: 'POST',
        path: api.path,
        headers: json,
        body: '{}',
      },
    ];
  }
  // Rejected requests come first: a rate limit must not hide what they test.
  return [
    {
      probe: 'cross-site-origin',
      label: `${base} (cross-site Origin)`,
      method,
      path: api.path,
      headers: { ...json, origin: NEURAL_VERIFY_FOREIGN_ORIGIN },
      body: body ?? '{}',
    },
    {
      probe: 'cross-site-fetch',
      label: `${base} (Sec-Fetch-Site: cross-site)`,
      method,
      path: api.path,
      headers: { ...json, 'sec-fetch-site': 'cross-site' },
      body: body ?? '{}',
    },
    {
      probe: 'oversized',
      label: `${base} (2 MB body)`,
      method,
      path: api.path,
      headers: json,
      body: Buffer.from(
        JSON.stringify({ padding: 'x'.repeat(OVERSIZED_BODY_BYTES) }),
      ),
    },
    valid,
    {
      probe: 'invalid-json',
      label: `${base} (invalid JSON)`,
      method,
      path: api.path,
      headers: json,
      body: '{"',
    },
    {
      probe: 'text-plain',
      label: `${base} (text/plain)`,
      method,
      path: api.path,
      headers: { ...api.headers, 'content-type': 'text/plain' },
      body: body ?? 'neural-verify',
    },
    {
      probe: 'wrong-method',
      label: `GET ${api.path} (wrong method)`,
      method: 'GET',
      path: api.path,
      headers: api.headers,
    },
  ];
}

/** Same-origin paths linked from an HTML page, without query or hash. */
export function neuralPageLinks(html: string): string[] {
  const links = new Set<string>();
  for (const match of html.matchAll(/<a\b[^>]*?\bhref\s*=\s*(["'])(.*?)\1/gi)) {
    const href = match[2]!.trim();
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    const path = href.split(/[?#]/)[0]!;
    if (/\.[a-z0-9]{2,5}$/i.test(path)) continue;
    links.add(path);
  }
  return [...links];
}

/** Whether a shared cache, such as a CDN, may store the response. */
export function isNeuralPubliclyCacheable(
  headers: Readonly<Record<string, string | string[]>>,
): boolean {
  const value = (name: string) => {
    const header = headers[name];
    return (Array.isArray(header) ? header.join(', ') : (header ?? ''))
      .toLowerCase()
      .trim();
  };
  const allows = (directives: string) =>
    directives !== '' &&
    !/\b(?:private|no-store|no-cache)\b/.test(directives) &&
    (/\bpublic\b/.test(directives) ||
      /\b(?:s-maxage|max-age)\s*=\s*"?[1-9]/.test(directives));
  // CDN-specific headers apply to the CDN, Cache-Control to every other cache.
  return [
    'cache-control',
    'vercel-cdn-cache-control',
    'cdn-cache-control',
    'surrogate-control',
  ].some((name) => allows(value(name)));
}

/** Higher for the route that wins when several match. */
export function neuralPathSpecificity(route: string): number {
  return route
    .split('/')
    .reduce(
      (score, segment) =>
        score +
        (segment === '**'
          ? 0
          : segment === '*' || segment.startsWith(':')
            ? 1
            : 2),
      0,
    );
}

/** Whether a path, with or without a query, belongs to a route template. */
export function neuralPathMatches(route: string, path: string): boolean {
  const pattern = route
    .split('/')
    .map((segment) =>
      segment === '**'
        ? '.*'
        : segment === '*' || segment.startsWith(':')
          ? '[^/]+'
          : segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    )
    .join('/');
  return new RegExp(`^${pattern}$`).test(path.split('?')[0]!);
}
