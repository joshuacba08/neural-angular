import { expect, test } from '@playwright/test';

// HU-API-005. Both versions must pass the same cases: that is what makes the
// comparison in docs/architecture/angular-api-express-comparison.md fair.
const versions = [
  { name: 'shared contract', page: '/products', api: '/api/products' },
  {
    name: 'handwritten Express',
    page: '/express/products',
    api: '/api/express/products',
  },
];
const notebook = { id: '42', name: 'Notebook', price: 12.5 };

for (const { name, page: base, api } of versions) {
  test.describe(`product through a ${name}`, () => {
    test('A1 shows a product, then its absence', async ({ page }) => {
      await page.goto(`${base}/42`);
      const product = page.getByTestId('product');
      await expect(product).toContainText('Notebook');
      await expect(product).toContainText('$12.50');
      await page.getByRole('link', { name: 'Missing' }).click();
      await expect(product).toHaveText('This product does not exist.');
    });

    test('leaving a slow product cancels its request', async ({ page }) => {
      await page.goto(`${base}/slow`);
      const product = page.getByTestId('product');
      await expect(product).toHaveText('Loading product…');
      const cancelled = page.waitForEvent('requestfailed', (request) =>
        request.url().endsWith(`${api}/slow`),
      );
      await page.getByRole('link', { name: 'Available' }).click();
      expect((await cancelled).failure()?.errorText).toBe('net::ERR_ABORTED');
      await expect(product).toContainText('$12.50');
      await expect(product).not.toContainText('Slow');
    });

    test('recovers from a failure with a retry', async ({ page }) => {
      await page.goto(`${base}/flaky`);
      const product = page.getByTestId('product');
      await expect(product).toContainText('could not be loaded');
      await page.getByRole('button', { name: 'Try again' }).click();
      await expect(product).toContainText('Recovered notebook');
    });

    test('A3 the server never sends an incompatible price', async ({
      page,
    }) => {
      const answers: { status: number; body: string }[] = [];
      // Read here, because the browser can discard the body of a response.
      await page.route(`**${api}/broken`, async (route) => {
        const response = await route.fetch();
        answers.push({
          status: response.status(),
          body: await response.text(),
        });
        await route.fulfill({ response });
      });
      await page.goto(`${base}/broken`);
      const product = page.getByTestId('product');
      await expect(product).toContainText('could not be loaded');
      await expect(product).not.toContainText('12.50');
      expect(answers).toHaveLength(1);
      expect(answers[0].status).toBe(500);
      expect(answers[0].body).toContain('internal_error');
      expect(answers[0].body).not.toContain('12.50');
    });

    test('A3 the page rejects a 200 from an incompatible server', async ({
      page,
    }) => {
      let body = '';
      await page.route(`**${api}/42`, (route) =>
        route.fulfill({ contentType: 'application/json', body }),
      );
      const product = page.getByTestId('product');
      // Text instead of a number, and the HTML fallback of a proxy.
      for (body of [
        JSON.stringify({ ...notebook, price: '12.50' }),
        '<!doctype html>',
      ]) {
        await page.goto(`${base}/42`);
        await expect(product).toContainText(
          'sent a product this version cannot read',
        );
        await expect(product).not.toContainText('12.50');
      }
      body = JSON.stringify(notebook);
      await page.getByRole('button', { name: 'Try again' }).click();
      await expect(product).toContainText('$12.50');
    });

    test('answers the same statuses, headers and bodies', async ({
      request,
    }) => {
      const cases = [
        ['GET', '/42', 200],
        ['GET', '/404', 404, 'product_not_found', 'Product not found.'],
        ['GET', '/42?other=1', 400, 'invalid_query', 'Invalid query.'],
        ['GET', '/broken', 500, 'internal_error', 'Something went wrong.'],
        ['POST', '/42', 405, 'method_not_allowed', 'Method not allowed.'],
      ] as const;
      for (const [method, path, status, code, message] of cases) {
        const response = await request.fetch(api + path, { method });
        const label = `${method} ${path}`;
        const headers = response.headers();
        expect(response.status(), label).toBe(status);
        expect(headers['cache-control'], label).toBe(
          status === 200
            ? 'public, max-age=0, must-revalidate'
            : 'private, no-store',
        );
        expect(headers['x-content-type-options'], label).toBe('nosniff');
        expect(headers['allow'], label).toBe(
          status === 405 ? 'GET' : undefined,
        );
        expect(await response.json(), label).toEqual(
          status === 200
            ? notebook
            : {
                error: { code, message },
                requestId: headers['x-neural-request-id'],
              },
        );
      }
    });
  });
}

test('contracts share the process with earlier routes and pages', async ({
  request,
}) => {
  const legacy = await request.get('/api/public-profile');
  expect((await legacy.json()).kind).toBe('public-profile');
  // Rejected before its rate limit, which another test uses up.
  const chat = await request.get('/api/ai/chat');
  expect(chat.status()).toBe(405);
  expect(chat.headers()['allow']).toBe('POST');
  const docs = await request.get('/docs');
  expect(await docs.text()).toContain('SSR contract');
  // The contract does not claim the URLs around it.
  const other = await request.get('/api/products/42/reviews');
  expect(other.status()).toBe(404);
  expect(other.headers()['content-type']).toContain('text/html');
});
