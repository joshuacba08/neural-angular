import type { IncomingMessage, ServerResponse } from 'node:http';
import {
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

export function createNeuralVercelNodeHandler(
  engine: Pick<AngularNodeAppEngine, 'handle'>,
  options: NeuralVercelNodeHandlerOptions = {},
): NeuralVercelNodeHandler {
  return async (request, response) => {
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

    await writeResponseToNodeResponse(
      applyNeuralVercelCacheHeaders(angularResponse),
      response,
    );
  };
}

export function applyNeuralVercelCacheHeaders(response: Response): Response {
  const cacheControl = response.headers.get('Cache-Control');
  if (!isPublicSharedCache(cacheControl)) {
    return response;
  }

  const headers = new Headers(response.headers);
  if (!headers.has('Vercel-CDN-Cache-Control')) {
    headers.set('Vercel-CDN-Cache-Control', cacheControl);
  }

  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
}

function isPublicSharedCache(value: string | null): value is string {
  if (!value) {
    return false;
  }

  const normalized = value.toLowerCase();
  return (
    normalized.includes('public') &&
    normalized.includes('s-maxage=') &&
    !normalized.includes('private') &&
    !normalized.includes('no-store')
  );
}
