import { expect, test, type Page } from '@playwright/test';

// HU-API-011, demonstration C: what the browser asks again after the server
// has rendered the page.

function apiRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith('/api/')) urls.push(pathname);
  });
  return urls;
}

/** Hydration is over once Angular has removed its marks. */
const hydrated = async (page: Page) => {
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[ngh]')).toHaveCount(0);
};

test('a public product is read once and not asked again', async ({
  page,
  request,
}) => {
  // This product fails on its odd reads, which counts them: read 1 is here,
  // read 2 renders the page, and read 3 must be the last one below.
  const api = '/api/products/flaky-once';
  expect((await request.get(api)).status()).toBe(500);
  const urls = apiRequests(page);
  await page.goto('/ssr/products/flaky-once');
  await expect(page.getByTestId('product')).toContainText('$45.00');
  await hydrated(page);
  await expect(page.getByTestId('product')).toContainText('$45.00');
  expect(urls).toEqual([]);
  expect((await request.get(api)).status()).toBe(500);
});

test('another product, and the first one again, are asked for', async ({
  page,
}) => {
  const urls = apiRequests(page);
  await page.goto('/ssr/products/42');
  const product = page.getByTestId('product');
  await hydrated(page);
  await page.getByRole('link', { name: 'Missing' }).click();
  await expect(product).toHaveText('This product does not exist.');
  // Coming back must not show the copy of the page, which may be old.
  await page.getByRole('link', { name: 'Available' }).click();
  await expect(product).toContainText('$12.50');
  expect(urls).toEqual(['/api/products/404', '/api/products/42']);
});

test('an error is not handed over, and can be tried again', async ({
  page,
}) => {
  const urls = apiRequests(page);
  await page.goto('/ssr/products/404');
  await expect(page.getByTestId('product')).toHaveText(
    'This product does not exist.',
  );
  await hydrated(page);
  expect(urls).toEqual(['/api/products/404']);
});

test('two users at once: each page has its account, and no copy of it', async ({
  browser,
  baseURL,
}) => {
  const visits = Array.from({ length: 8 }, async (_, i) => {
    const [mine, theirs] = i % 2 ? ['ada', 'bob'] : ['bob', 'ada'];
    const context = await browser.newContext();
    await context.addCookies([
      { name: 'demo_session', value: `${mine}-session`, url: baseURL },
    ]);
    const page = await context.newPage();
    const urls = apiRequests(page);
    const response = await page.goto('/ssr/account');
    expect(response?.headers()['cache-control']).toBe('private, no-store');
    const html = (await response?.text()) ?? '';
    const state = await page.locator('#ng-state').textContent();
    expect(html).toContain(`account-of-${mine}`);
    expect(html).not.toContain(`account-of-${theirs}`);
    expect(state).toContain('Notebook');
    expect(state).not.toContain('account-of');
    await hydrated(page);
    await expect(page.getByTestId('account')).toHaveText(`account-of-${mine}`);
    await expect(page.getByTestId('offer')).toHaveText('Notebook');
    // Only the private read is repeated.
    expect(urls).toEqual(['/api/account']);
    await context.close();
  });
  await Promise.all(visits);
});
