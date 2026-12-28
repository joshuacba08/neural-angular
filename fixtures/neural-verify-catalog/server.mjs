// The API of api.catalog.json, to test how neural-verify reads a catalog.
// Each BUG_* switch plants one mistake. It prints every write that it runs.
import { createServer } from 'node:http';

const bug = (name) => process.env[`BUG_${name}`] === '1';
const item = { id: 'private-value', price: 1 };

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  let size = 0;
  for await (const chunk of request) size += chunk.length;
  const send = (status, value, cache = 'private, no-store') => {
    response.writeHead(status, {
      'content-type': 'application/json',
      'cache-control': cache,
      'x-content-type-options': 'nosniff',
      'ratelimit-limit': '100',
    });
    response.end(value === undefined ? undefined : JSON.stringify(value));
  };
  const fail = (status, code) => send(status, { error: { code } });
  const route = `${request.method} ${url.pathname}`;
  const signedIn = request.headers.cookie === 'session=test-user';
  const write = request.method === 'POST' || request.method === 'DELETE';
  if (write) {
    if (request.headers.origin || request.headers['sec-fetch-site'])
      return fail(403, 'forbidden_origin');
    if (size > 1_000) return fail(413, 'body_too_large');
  }

  if (route === 'GET /health') return send(200, { ok: true });
  if (route === 'GET /api/items') {
    return send(
      200,
      bug('DATA') ? [{ ...item, price: 'secret-price' }] : [item],
    );
  }
  if (route === 'POST /api/items') {
    if (!request.headers['content-type']?.includes('json'))
      return fail(415, 'unsupported_media_type');
    if (size < 5) return fail(400, 'invalid_body');
    console.log('WRITE create');
    return send(bug('STATUS') ? 200 : 201, item);
  }
  if (route === 'GET /api/account') {
    if (!signedIn && !bug('ACCESS')) return fail(401, 'unauthenticated');
    return send(200, bug('EXTRA') ? { ...item, card: 'secret-card' } : item);
  }
  if (route === 'GET /api/search') {
    return url.searchParams.has('q')
      ? send(200, [item])
      : fail(400, 'invalid_query');
  }
  if (url.pathname.startsWith('/api/items/')) {
    if (request.method === 'DELETE') {
      if (!signedIn) return fail(401, 'unauthenticated');
      console.log('WRITE remove');
      return send(204);
    }
    if (request.method === 'GET') {
      return url.pathname.endsWith('/none')
        ? fail(
            bug('ERROR_STATUS') ? 410 : 404,
            bug('ERROR') ? 'other_code' : 'item_not_found',
          )
        : send(200, item, 'public, max-age=60');
    }
  }
  if (url.pathname.startsWith('/api/')) return fail(405, 'method_not_allowed');
  response.writeHead(200, {
    'content-type': 'text/html',
    'x-content-type-options': 'nosniff',
  });
  response.end('<!doctype html><title>Fixture</title>');
}).listen(process.env.PORT);
