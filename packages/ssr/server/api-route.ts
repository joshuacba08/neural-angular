import { assertNeuralServerOnly } from './env.js';
import {
  createNeuralMemoryRateLimitStore,
  type NeuralRateLimitStore,
} from './rate-limit.js';
import { describeNeuralError } from './redact.js';

export type NeuralApiMethod =
  | 'GET'
  | 'HEAD'
  | 'POST'
  | 'PUT'
  | 'PATCH'
  | 'DELETE';

const UNSAFE_METHODS = new Set<string>(['POST', 'PUT', 'PATCH', 'DELETE']);
const DEFAULT_MAX_BODY_BYTES = 100_000;
const DEFAULT_TIMEOUT_MS = 60_000;

/**
 * An error the client may see. Throw it from `handler` or `body.parse` to
 * answer with a status and a stable code. Any other error becomes a 500 whose
 * details stay in the server log.
 */
export class NeuralApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly headers?: Readonly<Record<string, string>>;

  constructor(
    status: number,
    code: string,
    message: string,
    options: { headers?: Record<string, string>; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    if (!Number.isInteger(status) || status < 400 || status > 599) {
      throw new Error('NeuralApiError status must be between 400 and 599.');
    }
    if (!/^[a-z][a-z0-9_]*$/.test(code)) {
      throw new Error('NeuralApiError code must be snake_case.');
    }
    this.name = 'NeuralApiError';
    this.status = status;
    this.code = code;
    this.headers = options.headers;
  }
}

export interface NeuralApiContext<TBody> {
  readonly request: Request;
  readonly url: URL;
  /** The parsed JSON body, after `body.parse`. `undefined` without a body. */
  readonly body: TBody;
  readonly requestId: string;
  readonly clientIp?: string;
  /** Aborts when the timeout passes or the client disconnects. Pass it to upstream calls. */
  readonly signal: AbortSignal;
}

/** A `Response`, a JSON-serializable value, or `undefined` for 204. */
export type NeuralApiResult = Response | unknown;

export interface NeuralApiRateLimit {
  /** Requests allowed per key and window. */
  limit: number;
  windowMs: number;
  /** Groups requests. Defaults to the client IP. */
  key?: (context: {
    request: Request;
    clientIp?: string;
  }) => string | undefined;
  /**
   * Defaults to an in-process store for this route. Keys are prefixed with the
   * route name, so routes can share one store.
   */
  store?: NeuralRateLimitStore;
  /**
   * When the store fails, let requests through instead of answering 503.
   * The error is still reported to `onError`. Default false.
   */
  failOpen?: boolean;
}

export interface NeuralApiBodyOptions<TBody> {
  /** Larger bodies get 413. Default 100 000 bytes. */
  maxBytes?: number;
  /**
   * Validates the parsed JSON and returns the typed body: a Zod schema's
   * `parse`, or your own function. A throw becomes a 400 `invalid_body`;
   * throw NeuralApiError to choose the message.
   */
  parse?: (value: unknown) => TBody;
  /** A request without a body is accepted and `body` is `undefined`. Default false when `parse` is set. */
  optional?: boolean;
}

export interface NeuralApiRouteOptions<TBody> {
  /** Name used in logs. */
  name?: string;
  methods: readonly NeuralApiMethod[];
  /** JSON body handling for POST, PUT, PATCH and DELETE. */
  body?: NeuralApiBodyOptions<TBody>;
  /**
   * Origins allowed to call unsafe methods besides the request's own host,
   * for example `https://admin.example.com`.
   */
  allowedOrigins?: readonly string[];
  rateLimit?: NeuralApiRateLimit;
  /** Covers the handler and any streamed body. 0 disables it. Default 60 000. */
  timeoutMs?: number;
  /**
   * Read the client IP from `x-real-ip` and `x-forwarded-for`. Only enable it
   * behind a proxy that overwrites them. Defaults to true on Vercel.
   */
  trustProxyHeaders?: boolean;
  /** Receives unexpected errors. Defaults to a redacted `console.error`. */
  onError?: (
    error: unknown,
    info: { route: string; requestId: string },
  ) => void;
  handler: (
    context: NeuralApiContext<TBody>,
  ) => NeuralApiResult | Promise<NeuralApiResult>;
}

export interface NeuralApiCallContext {
  requestId?: string;
  /** Socket address, used when proxy headers are not trusted. */
  clientIp?: string;
  /** Aborts the handler, for example when the client disconnects. */
  signal?: AbortSignal;
}

export interface NeuralApiRoute {
  readonly name: string;
  readonly methods: readonly NeuralApiMethod[];
  /** Handles a Web `Request`. Use it directly on runtimes that speak Fetch. */
  fetch(request: Request, context?: NeuralApiCallContext): Promise<Response>;
}

/**
 * Declares a server API endpoint with safe defaults:
 *
 * - only the listed methods; others get 405, and there is no CORS;
 * - POST, PUT, PATCH and DELETE from another origin get 403, judged by
 *   `Origin` and `Sec-Fetch-Site` as Next.js Server Actions do;
 * - JSON bodies only, size-limited and validated;
 * - optional rate limit with standard `RateLimit-*` and `Retry-After` headers;
 * - a timeout and an abort signal for upstream calls;
 * - `Cache-Control: private, no-store` and `nosniff` unless the handler sets
 *   its own cache policy;
 * - unexpected errors become a generic 500 and are logged with secrets
 *   redacted.
 */
export function defineNeuralApiRoute<TBody = undefined>(
  options: NeuralApiRouteOptions<TBody>,
): NeuralApiRoute {
  assertNeuralServerOnly();
  const name = options.name ?? 'api';
  const methods = validateMethods(options.methods);
  const maxBytes = options.body?.maxBytes ?? DEFAULT_MAX_BODY_BYTES;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const allowedOrigins = new Set(
    (options.allowedOrigins ?? []).map((origin) => normalizeOrigin(origin)),
  );
  const rateLimit = options.rateLimit
    ? {
        ...validateRateLimit(options.rateLimit),
        store: options.rateLimit.store ?? createNeuralMemoryRateLimitStore(),
      }
    : undefined;
  assertNonNegativeInteger(maxBytes, 'body.maxBytes');
  assertNonNegativeInteger(timeoutMs, 'timeoutMs');
  const trustProxy = options.trustProxyHeaders ?? Boolean(readEnv('VERCEL'));
  const onError =
    options.onError ??
    ((error: unknown, info: { route: string; requestId: string }) => {
      console.error(
        `[neural-api] ${info.route} ${info.requestId} failed: ${describeNeuralError(error)}`,
      );
    });

  async function fetch(
    request: Request,
    call: NeuralApiCallContext = {},
  ): Promise<Response> {
    const requestId = call.requestId ?? crypto.randomUUID();
    const method = request.method.toUpperCase();
    const headers = new Headers();
    const timeout = new AbortController();
    const signal = call.signal
      ? AbortSignal.any([call.signal, timeout.signal])
      : timeout.signal;
    const timer =
      timeoutMs > 0
        ? setTimeout(
            () =>
              timeout.abort(
                new NeuralApiError(
                  504,
                  'timeout',
                  'The request took too long.',
                ),
              ),
            timeoutMs,
          )
        : undefined;
    let keepTimer = false;

    try {
      if (!methods.includes(method as NeuralApiMethod)) {
        throw new NeuralApiError(
          405,
          'method_not_allowed',
          'Method not allowed.',
          {
            headers: { Allow: methods.join(', ') },
          },
        );
      }

      if (UNSAFE_METHODS.has(method)) {
        assertSameOrigin(request, allowedOrigins);
      }

      const clientIp = resolveClientIp(request, trustProxy, call.clientIp);
      if (rateLimit) {
        await applyRateLimit(rateLimit, {
          route: name,
          request,
          clientIp,
          headers,
          signal,
          reportFailure: (error) => onError(error, { route: name, requestId }),
        });
      }

      const body = UNSAFE_METHODS.has(method)
        ? await readJsonBody(request, maxBytes, options.body, signal)
        : undefined;
      const parsed = parseBody(body, options.body);

      const result = await raceAbort(
        Promise.resolve(
          options.handler({
            request,
            url: new URL(request.url),
            body: parsed,
            requestId,
            clientIp,
            signal,
          }),
        ),
        signal,
      );
      const response = toResponse(result, headers);
      // A streamed body keeps the timeout until it ends.
      if (response.body && timer) {
        keepTimer = true;
        return withStreamCleanup(response, signal, () => clearTimeout(timer));
      }
      return response;
    } catch (error) {
      return errorResponse(error, headers, requestId, name, onError);
    } finally {
      if (timer && !keepTimer) clearTimeout(timer);
    }
  }

  return Object.freeze({ name, methods, fetch });
}

/**
 * Throws 403 when an unsafe request comes from another origin. Requests
 * without `Origin` and `Sec-Fetch-Site` are not from a browser, so they
 * cannot carry a user's cookies across sites, and are allowed.
 */
export function assertNeuralSameOrigin(
  request: Request,
  allowedOrigins: readonly string[] = [],
): void {
  assertSameOrigin(
    request,
    new Set(allowedOrigins.map((origin) => normalizeOrigin(origin))),
  );
}

function assertSameOrigin(
  request: Request,
  allowed: ReadonlySet<string>,
): void {
  const forbidden = () =>
    new NeuralApiError(
      403,
      'forbidden_origin',
      'Cross-origin requests are not allowed.',
    );
  const origin = request.headers.get('origin');
  const fetchSite = request.headers.get('sec-fetch-site');

  if (origin !== null) {
    // Browsers send "null" for sandboxed and privacy-sensitive contexts.
    if (origin === 'null') throw forbidden();
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw forbidden();
    }
    const originHost = parsed.host.toLowerCase();
    const hosts = [request.headers.get('host'), new URL(request.url).host];
    if (hosts.some((host) => host?.toLowerCase() === originHost)) return;
    if (allowed.has(parsed.origin)) return;
    throw forbidden();
  }

  if (
    fetchSite !== null &&
    fetchSite !== 'same-origin' &&
    fetchSite !== 'none'
  ) {
    throw forbidden();
  }
}

async function applyRateLimit(
  rateLimit: ReturnType<typeof validateRateLimit> & {
    store: NeuralRateLimitStore;
  },
  call: {
    route: string;
    request: Request;
    clientIp: string | undefined;
    headers: Headers;
    signal: AbortSignal;
    reportFailure: (error: unknown) => void;
  },
): Promise<void> {
  const { request, clientIp, headers } = call;
  const key = rateLimit.key?.({ request, clientIp }) ?? clientIp ?? 'unknown';
  let hit;
  try {
    hit = await raceAbort(
      Promise.resolve(
        rateLimit.store.increment(`${call.route}:${key}`, rateLimit.windowMs),
      ),
      call.signal,
    );
  } catch (error) {
    if (error instanceof NeuralApiError && error.code === 'client_closed') {
      throw error;
    }
    if (rateLimit.failOpen) {
      call.reportFailure(error);
      return;
    }
    // Fail closed: an unreachable store must not remove the cost limit.
    throw new NeuralApiError(
      503,
      'rate_limit_unavailable',
      'Try again later.',
      { cause: error },
    );
  }
  const resetSeconds = Math.max(
    0,
    Math.ceil((hit.resetAt - Date.now()) / 1000),
  );
  headers.set('RateLimit-Limit', String(rateLimit.limit));
  headers.set(
    'RateLimit-Remaining',
    String(Math.max(0, rateLimit.limit - hit.count)),
  );
  headers.set('RateLimit-Reset', String(resetSeconds));
  if (hit.count > rateLimit.limit) {
    throw new NeuralApiError(429, 'rate_limited', 'Too many requests.', {
      headers: { 'Retry-After': String(resetSeconds) },
    });
  }
}

async function readJsonBody(
  request: Request,
  maxBytes: number,
  options: NeuralApiBodyOptions<unknown> | undefined,
  signal: AbortSignal,
): Promise<unknown> {
  if (request.body === null) return undefined;
  const contentType = request.headers.get('content-type');
  // Only JSON: a cross-origin page cannot send it without a CORS preflight.
  const isJson =
    contentType !== null &&
    /^application\/(?:[\w.+-]+\+)?json\s*(?:;|$)/i.test(contentType);
  if (contentType !== null && !isJson) throw unsupportedMediaType();
  const length = request.headers.get('content-length');
  if (length !== null && Number(length) > maxBytes)
    throw bodyTooLarge(maxBytes);

  // Content-Length can be absent (chunked, HTTP/2), so count while reading.
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await raceAbort(reader.read(), signal);
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) throw bodyTooLarge(maxBytes);
      chunks.push(value);
    }
  } finally {
    reader.cancel().catch(() => undefined);
  }

  if (size === 0) return undefined;
  if (!isJson) throw unsupportedMediaType();
  if (!options) {
    throw new NeuralApiError(
      400,
      'unexpected_body',
      'This endpoint does not accept a body.',
    );
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw new NeuralApiError(
      400,
      'invalid_json',
      'The body is not valid JSON.',
    );
  }
}

function unsupportedMediaType(): NeuralApiError {
  return new NeuralApiError(
    415,
    'unsupported_media_type',
    'Send JSON with Content-Type: application/json.',
  );
}

function bodyTooLarge(maxBytes: number): NeuralApiError {
  return new NeuralApiError(
    413,
    'body_too_large',
    `The body exceeds ${maxBytes} bytes.`,
  );
}

function parseBody<TBody>(
  body: unknown,
  options: NeuralApiBodyOptions<TBody> | undefined,
): TBody {
  if (body === undefined) {
    if (options?.parse && !options.optional) {
      throw new NeuralApiError(400, 'missing_body', 'A JSON body is required.');
    }
    return undefined as TBody;
  }
  if (!options?.parse) return body as TBody;
  try {
    return options.parse(body);
  } catch (error) {
    if (error instanceof NeuralApiError) throw error;
    throw new NeuralApiError(400, 'invalid_body', 'The body is invalid.', {
      cause: error,
    });
  }
}

function toResponse(result: unknown, extra: Headers): Response {
  let response: Response;
  if (result instanceof Response) {
    // Responses from fetch() have immutable headers.
    response = new Response(result.body, {
      status: result.status,
      statusText: result.statusText,
      headers: new Headers(result.headers),
    });
  } else if (result === undefined) {
    response = new Response(null, { status: 204 });
  } else {
    response = Response.json(result);
  }
  for (const [name, value] of extra) response.headers.set(name, value);
  applySecurityHeaders(response.headers);
  return response;
}

function errorResponse(
  error: unknown,
  extra: Headers,
  requestId: string,
  route: string,
  onError: NonNullable<NeuralApiRouteOptions<unknown>['onError']>,
): Response {
  const known = error instanceof NeuralApiError ? error : undefined;
  if (!known || known.status >= 500) {
    try {
      onError(error, { route, requestId });
    } catch {
      // A failing logger must not change the response.
    }
  }
  const status = known?.status ?? 500;
  const response = Response.json(
    {
      error: {
        code: known?.code ?? 'internal_error',
        message: known?.message ?? 'Something went wrong.',
      },
      requestId,
    },
    { status },
  );
  for (const [name, value] of extra) response.headers.set(name, value);
  for (const [name, value] of Object.entries(known?.headers ?? {})) {
    response.headers.set(name, value);
  }
  applySecurityHeaders(response.headers);
  return response;
}

function applySecurityHeaders(headers: Headers): void {
  if (!headers.has('Cache-Control')) {
    headers.set('Cache-Control', 'private, no-store');
  }
  headers.set('X-Content-Type-Options', 'nosniff');
}

function withStreamCleanup(
  response: Response,
  signal: AbortSignal,
  cleanup: () => void,
): Response {
  const source = response.body!;
  const reader = source.getReader();
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    cleanup();
    signal.removeEventListener('abort', onAbort);
  };
  let streamController: ReadableStreamDefaultController<Uint8Array> | undefined;
  // Ends the stream on timeout even if the handler ignores the signal.
  const onAbort = () => {
    finish();
    streamController?.error(abortError(signal));
    reader.cancel(signal.reason).catch(() => undefined);
  };
  signal.addEventListener('abort', onAbort, { once: true });

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      streamController = controller;
    },
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          finish();
          controller.close();
        } else {
          controller.enqueue(value);
        }
      } catch (error) {
        finish();
        controller.error(error);
      }
    },
    cancel(reason) {
      finish();
      return reader.cancel(reason);
    },
  });
  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

async function raceAbort<T>(
  promise: Promise<T>,
  signal: AbortSignal,
): Promise<T> {
  if (signal.aborted) throw abortError(signal);
  let onAbort: (() => void) | undefined;
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(abortError(signal));
    signal.addEventListener('abort', onAbort, { once: true });
  });
  try {
    return await Promise.race([promise, aborted]);
  } finally {
    signal.removeEventListener('abort', onAbort!);
  }
}

function abortError(signal: AbortSignal): unknown {
  return signal.reason instanceof NeuralApiError
    ? signal.reason
    : new NeuralApiError(
        499,
        'client_closed',
        'The client closed the request.',
      );
}

function resolveClientIp(
  request: Request,
  trustProxy: boolean,
  socketIp: string | undefined,
): string | undefined {
  if (trustProxy) {
    const real = request.headers.get('x-real-ip')?.trim();
    if (real) return real;
    const forwarded = request.headers
      .get('x-forwarded-for')
      ?.split(',')[0]
      ?.trim();
    if (forwarded) return forwarded;
  }
  return socketIp;
}

function validateMethods(
  methods: readonly NeuralApiMethod[],
): NeuralApiMethod[] {
  const allowed = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'];
  const normalized = [
    ...new Set(methods.map((method) => method.toUpperCase())),
  ];
  if (
    normalized.length === 0 ||
    normalized.some((method) => !allowed.includes(method))
  ) {
    throw new Error(
      `Neural API methods must be some of ${allowed.join(', ')}.`,
    );
  }
  return normalized as NeuralApiMethod[];
}

function validateRateLimit(rateLimit: NeuralApiRateLimit) {
  assertPositiveInteger(rateLimit.limit, 'rateLimit.limit');
  assertPositiveInteger(rateLimit.windowMs, 'rateLimit.windowMs');
  return {
    limit: rateLimit.limit,
    windowMs: rateLimit.windowMs,
    key: rateLimit.key,
    failOpen: rateLimit.failOpen ?? false,
  };
}

function normalizeOrigin(origin: string): string {
  const parsed = new URL(origin);
  if (
    parsed.origin === 'null' ||
    parsed.href.replace(/\/$/, '') !== parsed.origin
  ) {
    throw new Error(
      `Neural API allowedOrigins entries must be bare origins: ${origin}`,
    );
  }
  return parsed.origin;
}

function assertPositiveInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(`Neural API ${name} must be a positive integer.`);
  }
}

function assertNonNegativeInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`Neural API ${name} must be a non-negative integer.`);
  }
}

function readEnv(name: string): string | undefined {
  return (
    globalThis as { process?: { env?: Record<string, string | undefined> } }
  ).process?.env?.[name];
}
