// A tiny app shaped like an Angular SSR build, used to test neural-verify.
// Each LEAK_* switch plants one bug; neural-verify must fail with the check
// that names it. build.mjs copies this file to dist/app/server/server.mjs.
import { createServer } from 'node:http';
import {
  defineNeuralApiRoute,
  defineNeuralServerEnv,
  NeuralApiError,
  neuralEnv,
  toNeuralNodeHandler,
} from '__NEURAL_SERVER_ENTRY__';

const flag = (name) => process.env[name] === '1';

// Test hook: a crash that happens only while neural-verify discovers the schema.
if (flag('DISCOVERY_CRASH') && process.env.NEURAL_VERIFY_SCHEMA) {
  throw new Error('Cannot find module ./discovery-only.mjs');
}

let env;
try {
  env = defineNeuralServerEnv({
    FIXTURE_API_KEY: neuralEnv.secret({
      minLength: 24,
      pattern: /^sk-[A-Za-z0-9]{20,}$/,
    }),
    FIXTURE_WEBHOOK_SECRET: neuralEnv
      .secret({ pattern: /^[a-f0-9]{32}$/ })
      .optional(),
    FIXTURE_MODE: neuralEnv.string({ default: 'demo' }),
    // Looks secret by name, declared as not secret: it must reach the server.
    FIXTURE_AUTH_MODE: neuralEnv.string({ oneOf: ['strict', 'open'] }),
  });
} catch (error) {
  // Bug: starting without required configuration.
  if (!flag('START_WITHOUT_KEY')) throw error;
  console.warn('Configuration is incomplete; starting anyway.');
  env = { FIXTURE_MODE: 'demo' };
}

const key = () => env.FIXTURE_API_KEY?.reveal() ?? '';

if (flag('LEAK_LOG')) {
  // Bug: logging the raw value.
  console.log(`Using provider key ${key()}`);
}

async function callProvider() {
  // The provider rejects the key and repeats it in its message, as some do.
  throw new Error(`Incorrect API key provided: ${key()}`);
}

const chat = defineNeuralApiRoute({
  name: 'chat',
  methods: ['POST'],
  // Bug: no practical body limit.
  body: { maxBytes: flag('NO_BODY_LIMIT') ? 10 * 1024 * 1024 : 2000 },
  rateLimit: { limit: 100, windowMs: 60_000 },
  handler: async () => {
    try {
      return await callProvider();
    } catch (error) {
      // Bug: forwarding the provider's message to the client.
      if (flag('LEAK_ERROR')) {
        throw new NeuralApiError(502, 'provider_error', error.message);
      }
      throw error;
    }
  },
});
const chatHandler = flag('NO_ORIGIN')
  ? plainChatHandler
  : toNeuralNodeHandler(chat);

// Bug: a hand-written POST handler that checks everything but the origin.
function plainChatHandler(request, response) {
  if (request.method !== 'POST') return json(response, 405, {});
  if (!request.headers['content-type']?.includes('application/json')) {
    return json(response, 415, {});
  }
  let size = 0;
  let tooLarge = false;
  request.on('data', (chunk) => {
    size += chunk.length;
    if (size > 2000 && !tooLarge) {
      tooLarge = true;
      json(response, 413, {});
    }
  });
  request.on('end', () => {
    if (!tooLarge) json(response, 502, { error: 'provider unavailable' });
  });
}

const PUBLIC = 'public, max-age=60, s-maxage=300';
const PRIVATE = 'private, no-store';

function common(extra = {}) {
  return {
    ...(flag('NO_NOSNIFF') ? {} : { 'x-content-type-options': 'nosniff' }),
    // Bug: naming the server software.
    ...(flag('POWERED_BY') ? { 'x-powered-by': 'FixtureServer/1.0' } : {}),
    ...extra,
  };
}

function page(response, status, cacheControl, body, headers = {}, head = '') {
  response.writeHead(
    status,
    common({
      'content-type': 'text/html; charset=utf-8',
      'cache-control': cacheControl,
      ...headers,
    }),
  );
  response.end(
    `<!doctype html><html><head>${head}</head><body>${body}</body></html>`,
  );
}

function json(response, status, value, cacheControl = PRIVATE) {
  response.writeHead(
    status,
    common({
      'content-type': 'application/json',
      'cache-control': cacheControl,
    }),
  );
  response.end(JSON.stringify(value));
}

function canonicalOrigin(request) {
  // Bug: trusting X-Forwarded-Host from any client.
  if (flag('TRUST_FORWARDED_HOST') && request.headers['x-forwarded-host']) {
    return `https://${request.headers['x-forwarded-host']}`;
  }
  // Bug: building absolute links from the Host header.
  if (flag('TRUST_HOST')) return `http://${request.headers.host}`;
  return 'https://fixture.example';
}

const port = Number(process.env.PORT ?? 4300);
const allowedHosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`]);

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  if (!flag('TRUST_HOST') && !allowedHosts.has(request.headers.host ?? '')) {
    page(response, 400, PRIVATE, 'Host not allowed');
    return;
  }

  if (url.pathname === '/api/chat') {
    void chatHandler(request, response);
    return;
  }
  if (url.pathname === '/api/status') {
    if (request.method !== 'GET') {
      json(response, 405, { error: { code: 'method_not_allowed' } });
      return;
    }
    const status = { ok: true, mode: env.FIXTURE_MODE };
    // Bug: a hint of the key.
    if (flag('LEAK_PARTIAL')) status.keyHint = key().slice(0, 16);
    // Bug: a variable read from process.env, never declared.
    if (flag('LEAK_UNDECLARED')) status.legacy = process.env.LEGACY_TOKEN;
    // Bug: returning the stack trace of an error.
    if (flag('LEAK_STACK')) status.error = new Error('database down').stack;
    // Bug: an API response that CDNs may share.
    json(response, 200, status, flag('PUBLIC_API') ? PUBLIC : PRIVATE);
    return;
  }

  const account = url.pathname === '/account';
  if (url.pathname === '/' || account || url.pathname.startsWith('/product/')) {
    const state = { greeting: 'hello' };
    // Bug: SSR state carries the key, base64-encoded.
    if (flag('LEAK_TRANSFER')) {
      state.config = Buffer.from(`key=${key()}`).toString('base64');
    }
    let extra = flag('LEAK_TEMPLATE') ? `<p>Key: ${key()}</p>` : '';
    // Bug: a public page greets the visitor by their session cookie.
    if (flag('REFLECT_COOKIE') && !account) {
      extra += `<p>Session: ${request.headers.cookie ?? 'none'}</p>`;
    }
    const head = `<link rel="canonical" href="${canonicalOrigin(request)}${url.pathname}">`;
    const headers = {};
    // Bug: a debug header.
    if (flag('LEAK_HEADER')) headers['x-debug-key'] = key();
    // Bug: a cookie on a public page.
    if (flag('COOKIE_ON_PUBLIC') && !account) {
      headers['set-cookie'] = 'visitor=1; Path=/; HttpOnly';
    }
    // Bug: the private page is sent with a public policy.
    const cacheControl = account && !flag('ACCOUNT_PUBLIC') ? PRIVATE : PUBLIC;
    page(
      response,
      200,
      cacheControl,
      `<h1>Fixture</h1><a href="/product/sample">Product</a> <a href="/account">Account</a>${extra}` +
        `<script id="ng-state" type="application/json">${JSON.stringify(state)}</script>`,
      headers,
      head,
    );
    return;
  }
  page(response, 404, PUBLIC, '<h1>Not found</h1>');
});

server.listen(port, () => {
  console.log(`Fixture listening on http://localhost:${port}`);
});
