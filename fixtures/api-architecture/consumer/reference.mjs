import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import express from 'express';
import { chromium, expect } from '@playwright/test';
import * as contracts from '@probe/product/contracts';
import { reference } from '@probe/product/server';

const { decode, parseParams, url } = contracts;
const legacy = 'parse' in contracts;
const data = JSON.parse(readFileSync('product.json', 'utf8'));
assert.deepEqual(decode(data.valid), data.valid);
for (const row of [data.invalid, data.extra])
  assert.throws(
    () => decode(row),
    legacy ? /invalid_contract/ : /invalid_response/,
  );
assert.throws(
  () => parseParams({ id: '' }),
  legacy ? /invalid_contract/ : /invalid_params/,
);
if (legacy) {
  assert.throws(
    () =>
      contracts.parse(
        { '~standard': { validate: async () => ({ value: 1 }) } },
        1,
      ),
    /async_schema_unsupported/,
  );
}

const started = Promise.withResolvers();
const cancelled = Promise.withResolvers();
const app = express();
const intercepted = [];
app.use((req, res, next) => {
  if (req.get('X-Probe') === 'angular') intercepted.push(req.path);
  // Simula una respuesta incompatible de otro proveedor, sin pasar por Express de referencia.
  if (req.path === url({ id: 'bad' })) return res.json(data.invalid);
  if (req.path === url({ id: 'html' })) return res.send('<html></html>');
  if (req.path === url({ id: 'down' })) return req.socket.destroy();
  next();
});
app.use(
  reference(async ({ id }, signal) => {
    if (id === 'slow') {
      started.resolve();
      await once(signal, 'abort', { signal: AbortSignal.timeout(10000) });
      cancelled.resolve();
      return;
    }
    if (id === 'wrong-price') return data.invalid;
    if (id === 'extra') return data.extra;
    if (id === data.valid.id) return data.valid;
  }),
);
app.use(express.static('dist/browser'));
const server = app.listen(0, '127.0.0.1');
let browser;
try {
  await once(server, 'listening', { signal: AbortSignal.timeout(5000) });
  const base = 'http://127.0.0.1:' + server.address().port;
  console.log('Express', process.pid, base);
  const get = (id, method = 'GET') =>
    fetch(base + url({ id }), { method, signal: AbortSignal.timeout(5000) });
  const ok = await get('42');
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), data.valid);
  for (const [id, status, code, message] of [
    [
      data.missing.id,
      data.missing.status,
      data.missing.code,
      data.missing.message,
    ],
    ['wrong-price', 500, 'internal_error', 'Something went wrong.'],
    ['extra', 500, 'internal_error', 'Something went wrong.'],
  ]) {
    const response = await get(id);
    assert.equal(response.status, status);
    const body = await response.json();
    assert.match(body.requestId, /^[0-9a-f-]{36}$/);
    assert.deepEqual(body, {
      error: { code, message },
      requestId: body.requestId,
    });
  }
  const unsupported = await get('42', 'POST');
  assert.equal(unsupported.status, 405);
  assert.equal(unsupported.headers.get('allow'), 'GET');
  await unsupported.text();

  browser = await chromium.launch({ timeout: 15000 });
  console.log('Chromium', browser.version());
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  const output = page.locator('output');
  const bounded = (promise) =>
    Promise.race([
      promise,
      new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error('Browser request timed out')),
          8000,
        ).unref(),
      ),
    ]);
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await bounded(started.promise);
  await page.getByText('Product', { exact: true }).click();
  await bounded(cancelled.promise);
  await expect(output).toHaveText('Notebook 12.5');
  await page.getByText('Missing', { exact: true }).click();
  await expect(output).toHaveText(legacy ? 'error' : '404 product_not_found');
  await page.getByText('Product', { exact: true }).click();
  await expect(output).toHaveText('Notebook 12.5');
  await page.getByText('Invalid', { exact: true }).click();
  await expect(output).toHaveText(
    legacy ? 'error' : 'contract invalid_response',
  );
  const visited = ['slow', '42', '404', '42', 'bad'];
  if (!legacy) {
    await page.getByText('Fallback', { exact: true }).click();
    await expect(output).toHaveText('contract invalid_response');
    await page.getByText('Offline', { exact: true }).click();
    await expect(output).toHaveText('network');
    await page.getByText('Product', { exact: true }).click();
    await expect(output).toHaveText('Notebook 12.5');
    const reloaded = page.waitForResponse('**' + url({ id: '42' }));
    await page.getByText('Reload', { exact: true }).click();
    await reloaded;
    await expect(output).toHaveText('Notebook 12.5');
    visited.push('html', 'down', '42', '42');
  }
  // The browser may retry a connection that closed without a response.
  assert.deepEqual(
    intercepted.filter(
      (path, i) => path !== url({ id: 'down' }) || path !== intercepted[i - 1],
    ),
    visited.map((id) => url({ id })),
  );
  console.log(
    'PASS Node, Express, Angular HTTP interceptor, cancellation and invalid 200',
  );
} finally {
  try {
    await browser?.close();
  } finally {
    const closed = new Promise((resolve) => server.close(resolve));
    server.closeAllConnections();
    await closed;
  }
}
