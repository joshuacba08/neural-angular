/// <reference types="node" />

import type { IncomingMessage, ServerResponse } from 'node:http';
import type { NeuralApiRoute } from './api-route.js';
import { describeNeuralError } from './redact.js';

export type NeuralNodeHandler = (
  request: IncomingMessage,
  response: ServerResponse,
) => Promise<void>;

export interface NeuralNodeHandlerOptions {
  /**
   * Build the request URL from `x-forwarded-host` and `x-forwarded-proto`.
   * Leave it off unless a proxy overwrites them. The route has its own
   * `trustProxyHeaders` for the client IP.
   */
  trustProxyHeaders?: boolean;
}

/**
 * Adapts a Neural API route to Node.js and Express:
 * `app.post('/api/chat', toNeuralNodeHandler(chatRoute))`.
 *
 * Mount it before body parsers such as `express.json()`: the route reads and
 * limits the body itself. An `X-Neural-Request-Id` header already set on the
 * response is reused as the request ID. Uses only Node.js built-ins.
 */
export function toNeuralNodeHandler(
  route: NeuralApiRoute,
  options: NeuralNodeHandlerOptions = {},
): NeuralNodeHandler {
  return async (request, response) => {
    if (
      (request as { body?: unknown }).body !== undefined ||
      request.readableEnded
    ) {
      console.error(
        `[neural-api] ${route.name}: another middleware already read the body. ` +
          'Mount Neural API routes before express.json() and similar parsers.',
      );
      response.statusCode = 500;
      response.setHeader('Cache-Control', 'private, no-store');
      response.setHeader('Content-Type', 'application/json');
      response.end(
        '{"error":{"code":"internal_error","message":"Something went wrong."}}',
      );
      return;
    }

    const disconnected = new AbortController();
    response.once('close', () => {
      if (!response.writableFinished) disconnected.abort();
    });

    try {
      const existingId = response.getHeader('x-neural-request-id');
      const webResponse = await route.fetch(
        toWebRequest(request, options.trustProxyHeaders ?? false),
        {
          requestId: typeof existingId === 'string' ? existingId : undefined,
          clientIp: request.socket.remoteAddress,
          signal: disconnected.signal,
        },
      );
      await writeWebResponse(webResponse, response, disconnected.signal);
    } catch (error) {
      console.error(
        `[neural-api] ${route.name} failed: ${describeNeuralError(error)}`,
      );
      if (!response.headersSent) {
        response.statusCode = 500;
        response.setHeader('Cache-Control', 'private, no-store');
      }
      response.end();
    }
  };
}

function toWebRequest(request: IncomingMessage, trustProxy: boolean): Request {
  const method = request.method ?? 'GET';
  const headers = new Headers();
  for (const [name, value] of Object.entries(request.headers)) {
    // HTTP/2 pseudo-headers are not valid header names.
    if (name.startsWith(':') || value === undefined) continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      headers.append(name, item);
    }
  }
  const forwarded = (name: string) =>
    trustProxy
      ? headers.get(name)?.split(',')[0]?.trim() || undefined
      : undefined;
  const encrypted = (request.socket as { encrypted?: boolean }).encrypted;
  const protocol =
    forwarded('x-forwarded-proto') === 'https' || encrypted ? 'https' : 'http';
  const host =
    forwarded('x-forwarded-host') ??
    headers.get('host') ??
    (request.headers[':authority'] as string | undefined) ??
    'localhost';
  const withBody = method !== 'GET' && method !== 'HEAD';

  return new Request(`${protocol}://${host}${request.url ?? '/'}`, {
    method,
    headers,
    // IncomingMessage is an async iterable of chunks, which fetch accepts.
    body: withBody ? (request as unknown as BodyInit) : undefined,
    duplex: withBody ? 'half' : undefined,
  } as RequestInit);
}

async function writeWebResponse(
  source: Response,
  destination: ServerResponse,
  signal: AbortSignal,
): Promise<void> {
  destination.statusCode = source.status;
  if (source.statusText) destination.statusMessage = source.statusText;
  const cookies = source.headers.getSetCookie();
  for (const [name, value] of source.headers) {
    if (name !== 'set-cookie') destination.setHeader(name, value);
  }
  if (cookies.length > 0) destination.setHeader('set-cookie', cookies);

  if (!source.body) {
    destination.end();
    return;
  }
  const reader = source.body.getReader();
  const cancel = () => reader.cancel().catch(() => undefined);
  signal.addEventListener('abort', cancel, { once: true });
  try {
    destination.flushHeaders();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!destination.write(value)) {
        await new Promise<void>((resolve) => {
          const resume = () => {
            destination.off('drain', resume);
            destination.off('close', resume);
            resolve();
          };
          destination.once('drain', resume);
          destination.once('close', resume);
        });
        if (signal.aborted) break;
      }
    }
    destination.end();
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}
