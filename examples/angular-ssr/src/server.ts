import 'dotenv/config';

import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
} from '@angular/ssr/node';
import {
  createNeuralVercelNodeHandler,
  createNeuralVercelRuntimeOptions,
} from '@neuralangular/angular-adapters/vercel';
import express from 'express';
import { createHmac } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toNeuralNodeHandler } from '@neural/angular-ssr/server';
import { createLocalApi, mountApi } from '@neuralangular/angular-api/server';
import { chatRoute } from './ai-routes';
import { readProductWithExpress } from './comparison/express-product.route';
import { serverEnv } from './server-env';
import { apiRoutes } from './server/api.generated';

const serverDistFolder = dirname(fileURLToPath(import.meta.url));
const browserDistFolder = resolve(serverDistFolder, '../browser');
const port = process.env['PORT'] || 4000;

const app = express();
const vercelRuntime = createNeuralVercelRuntimeOptions(process.env, {
  allowedHosts: [`localhost:${port}`, `127.0.0.1:${port}`],
});
const trustedProxyHeaders = process.env['VERCEL']
  ? (['x-forwarded-host', 'x-forwarded-proto'] as const)
  : false;
const angularApp = new AngularNodeAppEngine({
  allowedHosts: process.env['VERCEL']
    ? vercelRuntime.allowedHosts
    : ['localhost', '127.0.0.1'],
  trustProxyHeaders: trustedProxyHeaders,
});
const localApi = createLocalApi(apiRoutes);
const allowedHosts = new Set(vercelRuntime.allowedHosts ?? []);
const apiHits = new Map<string, number>();
let fallbackRequestId = 0;

app.disable('x-powered-by');

app.use((req, res, next) => {
  const host = req.headers.host ?? '';

  if (host && allowedHosts.size > 0 && !allowedHosts.has(host.toLowerCase())) {
    res.status(400).send('Host is not allowed for this Neural SSR example.');
    return;
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()',
  );
  fallbackRequestId += 1;
  const requestId =
    globalThis.crypto?.randomUUID?.() ??
    `req_${fallbackRequestId.toString(36)}`;
  res.locals['neuralRequestId'] = requestId;
  res.setHeader('X-Neural-Request-Id', requestId);
  next();
});

app.get('/old-docs', (_req, res) => {
  res.redirect(308, '/docs');
});

app.get('/api/public-profile', (_req, res) => {
  const hit = incrementApiHit('public-profile');
  const cacheControl =
    'public, max-age=60, s-maxage=300, stale-while-revalidate=900';
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('Vercel-CDN-Cache-Control', cacheControl);
  res.setHeader('ETag', '"neural-public-profile-v1"');
  res.setHeader(
    'Last-Modified',
    new Date('2026-01-01T00:00:00.000Z').toUTCString(),
  );
  res.json({
    kind: 'public-profile',
    requestId: res.locals['neuralRequestId'],
    hit,
  });
});

app.get('/api/private-profile', (_req, res) => {
  const hit = incrementApiHit('private-profile');
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({
    kind: 'private-profile',
    requestId: res.locals['neuralRequestId'],
    user: 'demo-user',
    hit,
  });
});

app.get('/api/concurrency', (req, res) => {
  const tenant = safeQueryValue(req.query['tenant'], 'tenant-default');
  const locale = safeQueryValue(req.query['locale'], 'en-US');
  const user = safeQueryValue(req.query['user'], 'anonymous');
  const hit = incrementApiHit(`concurrency:${tenant}:${locale}:${user}`);
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({
    kind: 'concurrency',
    requestId: res.locals['neuralRequestId'],
    tenant,
    locale,
    user,
    hit,
  });
});

/**
 * Stands in for an endpoint that calls a provider such as OpenAI with a
 * server-only key. The browser gets the result, never the key.
 */
app.get('/api/ai/status', (_req, res) => {
  const secret = serverEnv.NEURAL_API_SECRET;
  const requestId = String(res.locals['neuralRequestId']);
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({
    kind: 'ai-status',
    requestId,
    configured: secret !== undefined,
    // A value derived from the key, as a provider response would be.
    signature: secret
      ? createHmac('sha256', secret.reveal())
          .update(requestId)
          .digest('hex')
          .slice(0, 16)
      : null,
    // What a mistake looks like: serializing the secret prints [redacted].
    redactionProbe: secret
      ? { text: `${secret}`, json: JSON.stringify({ secret }) }
      : null,
  });
});

// Mounted before any body parser: the route reads and limits the body itself.
app.all('/api/ai/chat', toNeuralNodeHandler(chatRoute));

// Shared contracts. The Express route answers the same way, written by hand.
mountApi(app, apiRoutes);
app.all('/api/express/products/:id', readProductWithExpress);

/**
 * Serve static files from /browser
 */
if (!process.env['VERCEL']) {
  app.use(
    express.static(browserDistFolder, {
      maxAge: '1y',
      index: false,
      redirect: false,
    }),
  );
}

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use('/**', (req, res, next) => {
  // Pages read the contracts in this process, without an HTTP call.
  const context = localApi({ clientIp: req.socket.remoteAddress });
  const handler = createNeuralVercelNodeHandler({
    handle: (request) => angularApp.handle(request, context),
  });
  handler(req, res).catch(next);
});

/**
 * Start the server if this module is the main entry point, or it is ran via PM2.
 * The server listens on the port defined by the `PORT` environment variable, or defaults to 4000.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  app.listen(port, () => {
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

/**
 * Request handler used by the Angular CLI (for dev-server and during build) or Firebase Cloud Functions.
 */
export const reqHandler = createNodeRequestHandler(app);

export default reqHandler;

function incrementApiHit(key: string): number {
  const next = (apiHits.get(key) ?? 0) + 1;
  apiHits.set(key, next);
  return next;
}

function safeQueryValue(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.length <= 80 ? value : fallback;
}
