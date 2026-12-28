import { expect, test } from '@playwright/test';

// HU-API-010. The page reads its contract while it renders on the server.

test('the HTML already has the product and its absence', async ({
  request,
}) => {
  const found = await request.get('/ssr/products/42');
  expect(found.headers()['cache-control']).toBe('private, no-store');
  const html = await found.text();
  expect(html).toContain('Notebook');
  expect(html).toContain('$12.50');
  const missing = await request.get('/ssr/products/none');
  expect(await missing.text()).toContain('This product does not exist.');
  const broken = await (await request.get('/ssr/products/broken')).text();
  expect(broken).toContain('could not be loaded');
  expect(broken).not.toContain('12.50');
});

test('a page and the API share one process state, and a failure runs once', async ({
  request,
}) => {
  // This product fails on its odd reads. A second attempt over HTTP would have
  // recovered, and a separate copy of the module would fail again below.
  const page = await request.get('/ssr/products/flaky-ssr');
  expect(await page.text()).toContain('could not be loaded');
  const api = await request.get('/api/products/flaky-ssr');
  expect(api.status()).toBe(200);
  expect((await api.json()).name).toBe('Recovered lamp');
});

test('the page works after hydration', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/ssr/products/42');
  const product = page.getByTestId('product');
  await expect(product).toContainText('$12.50');
  await page.getByRole('link', { name: 'Missing' }).click();
  await expect(page).toHaveURL(/\/ssr\/products\/404$/);
  await expect(product).toHaveText('This product does not exist.');
  expect(errors).toEqual([]);
});
