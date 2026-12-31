import { VERCEL_PROXY_HEADERS } from './runtime.js';
import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  createWebRequestFromNodeRequest,
  writeResponseToNodeResponse,
  type AngularNodeAppEngine,
} from '@angular/ssr/node';

export type NeuralVercelNodeHandler = (
  request: IncomingMessage,
  response: ServerResponse,
) => Promise<void>;

export interface NeuralVercelNodeHandlerOptions {
  onNoMatch?: (
    request: IncomingMessage,
    response: ServerResponse,
  ) => void | Promise<void>;
}

/**
 * Runs a server that takes a `Request` and returns a `Response`, such as Hono,
 * in a Vercel Function. The requests have the public address of the site, and
 * Vercel keeps a copy of the answers whose cache is public.
 *
 * ```ts
 * export default createNeuralVercelHandler((request) => app.fetch(request));
 * ```
 */
export function createNeuralVercelHandler(
  fetch: (request: Request) => Response | Promise<Response>,
): NeuralVercelNodeHandler {
  return createNeuralVercelNodeHandler({
    handle: async (nodeRequest) => {
      const onVercel = Boolean(process.env['VERCEL']);
      const request = createWebRequestFromNodeRequest(
        nodeRequest as IncomingMessage,
        // Only Vercel writes these headers. Elsewhere, anyone can.
        onVercel ? VERCEL_PROXY_HEADERS : false,
      );
      // It repeats the other headers, and Angular warns about it in the logs.
      if (onVercel) request.headers.delete('forwarded');
      return fetch(request);
    },
  });
}

export function createNeuralVercelNodeHandler(
  engine: Pick<AngularNodeAppEngine, 'handle'>,
  options: NeuralVercelNodeHandlerOptions = {},
): NeuralVercelNodeHandler {
  const onVercel = Boolean(process.env['VERCEL']);
  return async (request, response) => {
    const forwardedHost = request.headers['x-forwarded-host'];
    // Vercel's CDN keys by Host. Its forwarded host should name the same site.
    if (
      onVercel &&
      forwardedHost !== undefined &&
      (typeof forwardedHost !== 'string' ||
        forwardedHost.toLowerCase() !== request.headers.host?.toLowerCase())
    ) {
      response.statusCode = 400;
      response.setHeader('Cache-Control', 'private, no-store');
      response.end('Invalid forwarded host');
      return;
    }

    const angularResponse = await engine.handle(request);

    if (!angularResponse) {
      if (options.onNoMatch) {
        await options.onNoMatch(request, response);
        return;
      }

      response.statusCode = 404;
      response.setHeader('Cache-Control', 'private, no-store');
      response.end('Not Found');
      return;
    }

    const canShare =
      (request.method === 'GET' || request.method === 'HEAD') &&
      request.headers.authorization === undefined &&
      !response.hasHeader('Set-Cookie') &&
      !response.hasHeader('CDN-Cache-Control') &&
      !response.hasHeader('Vercel-CDN-Cache-Control');
    await writeResponseToNodeResponse(
      canShare
        ? applyNeuralVercelCacheHeaders(angularResponse)
        : angularResponse,
      response,
    );
  };
}

export function applyNeuralVercelCacheHeaders(response: Response): Response {
  const cacheControl = response.headers.get('Cache-Control');
  if (
    ![200, 301, 302, 307, 308, 404, 410].includes(response.status) ||
    response.headers.has('Set-Cookie') ||
    response.headers.has('CDN-Cache-Control') ||
    response.headers.has('Vercel-CDN-Cache-Control') ||
    response.headers
      .get('Vary')
      ?.split(',')
      .some((field) => /^(?:\*|cookie|authorization)$/i.test(field.trim())) ||
    !isPublicSharedCache(cacheControl)
  ) {
    return response;
  }

  const headers = new Headers(response.headers);
  headers.set('Vercel-CDN-Cache-Control', cacheControl);

  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
}

function isPublicSharedCache(value: string | null): value is string {
  // Quoted extensions can contain commas. Leave those policies to the CDN.
  if (!value || value.includes('"')) {
    return false;
  }

  const directives = value
    .toLowerCase()
    .split(',')
    .map((part) => part.trim());
  const sharedAges = directives.filter((part) => /^s-maxage\b/.test(part));
  return (
    directives.includes('public') &&
    sharedAges.length === 1 &&
    /^s-maxage\s*=\s*\d+$/.test(sharedAges[0]) &&
    !directives.some((part) => /^(?:private|no-cache|no-store)\b/.test(part))
  );
}
