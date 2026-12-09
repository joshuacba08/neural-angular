import { expect, test } from '@playwright/test';

test.describe('SSR v1 HTTP and no-JS behavior', () => {
  test.use({ javaScriptEnabled: false });

  test('only mirrors public cache policy to Vercel for eligible requests', async ({ request }) => {
    const product = await request.get('/product/vision-kit');
    expect(product.status()).toBe(200);
    expect(product.headers()['vercel-cdn-cache-control']).toContain('s-maxage=300');
    expect(product.headers()['vary']).toContain('Accept-Language');

    const authenticated = await request.get('/product/vision-kit', {
      headers: { Authorization: 'Bearer test' },
    });
    expect(authenticated.status()).toBe(200);
    expect(authenticated.headers()['vercel-cdn-cache-control']).toBeUndefined();
    const account = await request.get('/account');
    expect(account.headers()['cache-control']).toContain('no-store');
    expect(account.headers()['vercel-cdn-cache-control']).toBeUndefined();
  });

  test('renders SSR, CSR shell, redirects and 404 without JavaScript', async ({ page }) => {
    const product = await page.goto('/product/vision-kit');
    await expect(page.getByRole('heading', { name: 'Vision Kit' })).toBeVisible();
    expect(product?.headers()['cache-control']).toContain('stale-while-revalidate');
    expect(product?.headers()['x-neural-request-id']).toBeTruthy();

    const studio = await page.goto('/studio');
    expect(studio?.status()).toBe(200);
    expect(studio?.headers()['cache-control']).toContain('no-store');

    const notFound = await page.goto('/not-found');
    expect(notFound?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: 'Not found' })).toBeVisible();

    const redirect = await page.request.get('/old-docs', { maxRedirects: 0 });
    expect(redirect.status()).toBe(308);
    expect(redirect.headers()['location']).toBe('/docs');
  });
});

test.describe('SSR v1 hydration and transfer cache', () => {
  test('hydrates without console errors and supports interaction', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') {
        consoleErrors.push(message.text());
      }
    });

    await page.goto('/hydration/event-replay');
    await page.getByTestId('event-button').click();
    await expect(page.getByTestId('event-count')).toContainText('Count: 1');
    expect(consoleErrors.join('\n')).not.toMatch(/hydration|mismatch|NG05/i);
  });

  test('does not repeat public SSR GET after hydration', async ({ page }) => {
    let publicBrowserGets = 0;
    page.on('request', (request) => {
      if (request.method() === 'GET' && request.url().includes('/api/public-profile')) {
        publicBrowserGets += 1;
      }
    });

    await page.goto('/data/public');
    await expect(page.getByTestId('public-payload')).toContainText('public-profile');
    await page.waitForTimeout(750);
    expect(publicBrowserGets).toBe(0);
  });

  test('keeps private requests out of Transfer Cache', async ({ page }) => {
    let privateBrowserGets = 0;
    page.on('request', (request) => {
      if (request.method() === 'GET' && request.url().includes('/api/private-profile')) {
        privateBrowserGets += 1;
      }
    });

    const response = await page.goto('/data/private');
    await expect(page.getByTestId('private-payload')).toContainText('private-profile');
    await expect.poll(() => privateBrowserGets).toBeGreaterThan(0);

    const html = await page.content();
    expect(response?.headers()['cache-control']).toContain('no-store');
    expect(html).not.toContain('Bearer private-demo-token');
    expect(html).not.toContain('Authorization');
    expect(html).not.toContain('Cookie');
    expect(html).not.toContain('Set-Cookie');
  });

  test('serves incremental hydration demo routes', async ({ page }) => {
    await page.goto('/hydration/interaction');
    await expect(page.getByTestId('interaction-button')).toBeVisible();
    await page.getByTestId('interaction-button').click();
    await expect(page.getByTestId('interaction-button')).toContainText('Interaction hydrated');

    await page.goto('/hydration/client-only');
    await expect(page.getByTestId('client-only-active')).toBeVisible();
  });
});

test.describe('SSR v1 concurrency isolation', () => {
  test('does not mix tenant, locale, user or request metadata across parallel requests', async ({ request }) => {
    for (let run = 0; run < 3; run += 1) {
      const [alpha, beta] = await Promise.all([
        request.get('/concurrency?tenant=tenant-alpha&locale=es-ES&user=user-alpha'),
        request.get('/concurrency?tenant=tenant-beta&locale=en-US&user=user-beta'),
      ]);

      const alphaHtml = await alpha.text();
      const betaHtml = await beta.text();

      expect(alpha.status()).toBe(200);
      expect(beta.status()).toBe(200);
      expect(alpha.headers()['cache-control']).toContain('no-store');
      expect(beta.headers()['cache-control']).toContain('no-store');
      expect(alpha.headers()['x-neural-request-id']).toBeTruthy();
      expect(beta.headers()['x-neural-request-id']).toBeTruthy();
      expect(alpha.headers()['x-neural-request-id']).not.toBe(beta.headers()['x-neural-request-id']);

      expect(alphaHtml).toContain('tenant-alpha');
      expect(alphaHtml).toContain('es-ES');
      expect(alphaHtml).toContain('user-alpha');
      expect(alphaHtml).not.toContain('tenant-beta');
      expect(alphaHtml).not.toContain('user-beta');

      expect(betaHtml).toContain('tenant-beta');
      expect(betaHtml).toContain('en-US');
      expect(betaHtml).toContain('user-beta');
      expect(betaHtml).not.toContain('tenant-alpha');
      expect(betaHtml).not.toContain('user-alpha');
    }
  });
});
