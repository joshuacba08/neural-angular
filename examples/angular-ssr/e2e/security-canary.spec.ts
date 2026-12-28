import {
  expect,
  test,
  type APIResponse,
  type Response,
} from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { SECRET_CANARY } from './canary';

/**
 * The server runs with NEURAL_API_SECRET set to SECRET_CANARY (see
 * playwright.config.ts). These tests check that nothing the browser can
 * receive contains it: static files, SSR HTML, Transfer Cache state, API
 * responses and headers. docs/architecture/security-model.md lists them.
 */

const SERVER_ONLY_MARKER = 'neural:server-only-module';
const browserDist = resolve('dist/examples/angular-ssr/browser');

const ssrRoutes = [
  '/',
  '/docs',
  '/product/vision-kit',
  '/account',
  '/studio',
  '/products/42',
  '/products/new',
  '/express/products/42',
  '/data/public',
  '/data/private',
  '/concurrency',
  '/security/canary',
  '/hydration/basic',
  '/not-found',
  '/missing-route',
];

const apiRoutes = [
  '/api/ai/status',
  '/api/public-profile',
  '/api/private-profile',
  '/api/concurrency',
  '/api/products',
  '/api/products/42',
  '/api/express/products/42',
];

async function expectNoCanary(response: APIResponse | Response, label: string) {
  const body = await response.body().catch(() => Buffer.alloc(0));
  expect(body.includes(SECRET_CANARY), `${label} body`).toBe(false);
  const headers = JSON.stringify(
    'allHeaders' in response ? await response.allHeaders() : response.headers(),
  );
  expect(headers.includes(SECRET_CANARY), `${label} headers`).toBe(false);
}

function listFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}

test.describe('server secrets never reach the browser', () => {
  test('the server is running with the canary secret', async ({ request }) => {
    const response = await request.get('/api/ai/status');
    expect(response.status()).toBe(200);
    expect(response.headers()['cache-control']).toBe('private, no-store');
    expect(response.headers()['vercel-cdn-cache-control']).toBeUndefined();

    const payload = await response.json();
    expect(payload.configured).toBe(true);
    expect(payload.signature).toMatch(/^[a-f0-9]{16}$/);
    // Serializing the secret by mistake prints [redacted], not the value.
    expect(payload.redactionProbe).toEqual({
      text: '[redacted]',
      json: '{"secret":"[redacted]"}',
    });
    await expectNoCanary(response, '/api/ai/status');
  });

  test('static browser output holds no secret or server-only code', () => {
    const files = listFiles(browserDist);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const bytes = readFileSync(file);
      const name = relative(browserDist, file);
      expect(bytes.includes(SECRET_CANARY), name).toBe(false);
      expect(bytes.includes(SERVER_ONLY_MARKER), name).toBe(false);
    }
  });

  test('SSR HTML and API responses hold no secret', async ({ request }) => {
    for (const path of [...ssrRoutes, ...apiRoutes]) {
      const response = await request.get(path);
      expect(response.status(), path).toBeLessThan(500);
      await expectNoCanary(response, path);
    }
  });

  test('SSR renders the result and keeps the private response out of Transfer Cache', async ({
    request,
  }) => {
    const response = await request.get('/security/canary');
    const html = await response.text();
    expect(response.headers()['cache-control']).toContain('no-store');
    expect(html).toContain('Key configured');
    expect(html).toContain('[redacted]');

    const state = html.match(
      /<script id="ng-state" type="application\/json">([\s\S]*?)<\/script>/,
    )?.[1];
    expect(state, 'ng-state script').toBeTruthy();
    // Angular does not serialize private or no-store responses.
    expect(state).not.toContain('ai-status');
    expect(state!.includes(SECRET_CANARY)).toBe(false);
  });

  test('a hydrated page never receives the secret', async ({ page }) => {
    const checks: Promise<void>[] = [];
    page.on('response', (response) => {
      checks.push(expectNoCanary(response, response.url()));
    });

    await page.goto('/security/canary');
    await expect(page.getByTestId('ai-status')).toContainText('Key configured');
    await expect(page.getByTestId('ai-redaction')).toContainText('[redacted]');
    await page.getByRole('link', { name: 'Data' }).click();
    await expect(page.getByTestId('public-payload')).toBeVisible();
    await page.getByRole('link', { name: 'Secrets' }).click();
    await expect(page.getByTestId('ai-status')).toContainText('Key configured');
    await Promise.all(checks);

    const dom = await page.content();
    expect(dom.includes(SECRET_CANARY)).toBe(false);
    const storage = await page.evaluate(() =>
      JSON.stringify({
        ...localStorage,
        ...sessionStorage,
        c: document.cookie,
      }),
    );
    expect(storage.includes(SECRET_CANARY)).toBe(false);
  });
});

test.describe('API route defaults', () => {
  const chat = '/api/ai/chat';
  const sameOrigin = 'http://localhost:4100';
  const json = (prompt: unknown) => JSON.stringify({ prompt });

  test('a same-origin page can call the route', async ({ page }) => {
    const responses: Promise<void>[] = [];
    page.on('response', (response) => {
      if (response.url().endsWith(chat)) {
        responses.push(expectNoCanary(response, chat));
      }
    });
    await page.goto('/security/canary');
    await page.getByLabel('Prompt').fill('hello from the browser');
    await page.getByTestId('ai-ask').click();
    await expect(page.getByTestId('ai-answer')).toHaveText(
      'Echo: hello from the browser',
    );
    expect(responses.length).toBe(1);
    await Promise.all(responses);
  });

  test('answers JSON with private caching and rate limit headers', async ({
    request,
  }) => {
    const response = await request.post(chat, {
      headers: { origin: sameOrigin, 'content-type': 'application/json' },
      data: json('hi'),
    });
    expect(response.status()).toBe(200);
    const payload = await response.json();
    expect(payload.answer).toBe('Echo: hi');
    expect(payload.requestId).toBe(response.headers()['x-neural-request-id']);
    expect(response.headers()['cache-control']).toBe('private, no-store');
    expect(response.headers()['vercel-cdn-cache-control']).toBeUndefined();
    expect(response.headers()['x-content-type-options']).toBe('nosniff');
    expect(response.headers()['ratelimit-limit']).toBe('10');
    await expectNoCanary(response, chat);
  });

  test('refuses other origins, methods and content types', async ({
    request,
  }) => {
    const cases: Array<[string, () => Promise<APIResponse>, number]> = [
      [
        'foreign Origin',
        () =>
          request.post(chat, {
            headers: {
              origin: 'https://evil.example',
              'content-type': 'application/json',
            },
            data: json('x'),
          }),
        403,
      ],
      [
        'cross-site fetch without Origin',
        () =>
          request.post(chat, {
            headers: {
              'sec-fetch-site': 'cross-site',
              'content-type': 'application/json',
            },
            data: json('x'),
          }),
        403,
      ],
      [
        'CORS preflight',
        () =>
          request.fetch(chat, {
            method: 'OPTIONS',
            headers: {
              origin: 'https://evil.example',
              'access-control-request-method': 'POST',
            },
          }),
        405,
      ],
      ['GET', () => request.get(chat), 405],
      [
        'form post',
        () =>
          request.post(chat, {
            headers: {
              origin: sameOrigin,
              'content-type': 'text/plain',
            },
            data: json('x'),
          }),
        415,
      ],
      [
        'oversized body',
        () =>
          request.post(chat, {
            headers: { origin: sameOrigin, 'content-type': 'application/json' },
            data: json('x'.repeat(5_000)),
          }),
        413,
      ],
      [
        'invalid prompt',
        () =>
          request.post(chat, {
            headers: { origin: sameOrigin, 'content-type': 'application/json' },
            data: json(''),
          }),
        400,
      ],
    ];
    for (const [label, send, status] of cases) {
      const response = await send();
      expect(response.status(), label).toBe(status);
      expect(
        response.headers()['access-control-allow-origin'],
        label,
      ).toBeUndefined();
      expect(response.headers()['cache-control'], label).toBe(
        'private, no-store',
      );
      await expectNoCanary(response, label);
    }
  });

  test('hides provider errors that quote the key', async ({ request }) => {
    const response = await request.post(chat, {
      headers: { origin: sameOrigin, 'content-type': 'application/json' },
      data: json('simulate provider error'),
    });
    expect(response.status()).toBe(500);
    const payload = await response.json();
    expect(payload.error).toEqual({
      code: 'internal_error',
      message: 'Something went wrong.',
    });
    await expectNoCanary(response, 'provider error');
  });

  // Runs last: it uses up the rest of this client's window.
  test('rate limits a client with Retry-After', async ({ request }) => {
    let limited: APIResponse | undefined;
    for (let attempt = 0; attempt < 11 && !limited; attempt += 1) {
      const response = await request.post(chat, {
        headers: { origin: sameOrigin, 'content-type': 'application/json' },
        data: json(`attempt ${attempt}`),
      });
      if (response.status() === 429) limited = response;
      else expect(response.status()).toBe(200);
    }
    expect(limited, 'a 429 within the limit of 10').toBeDefined();
    expect(Number(limited!.headers()['retry-after'])).toBeGreaterThan(0);
    expect(limited!.headers()['ratelimit-remaining']).toBe('0');
    expect((await limited!.json()).error.code).toBe('rate_limited');
  });
});
