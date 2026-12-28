import { expect, test, type Page } from '@playwright/test';

// HU-API-006. The store starts empty and lives in the server process.
// Tests in one file run in order, so the rate limit test goes last.
const api = '/api/products';
const headers = {
  origin: 'http://localhost:4100',
  'content-type': 'application/json',
};

function countWrites(page: Page) {
  const writes: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET') writes.push(request.url());
  });
  return writes;
}

async function openForm(page: Page) {
  await page.goto('/products/new');
  // The list is private, so the browser reads it again once hydrated.
  await expect(page.getByTestId('saved-products')).not.toContainText('Loading');
  await page.waitForLoadState('networkidle');
}

async function submit(page: Page, name: string, price: string) {
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Price').fill(price);
  await page.getByRole('button', { name: 'Save' }).click();
}

test('one submit is one write; hydrating and reloading are none', async ({
  page,
}) => {
  const writes = countWrites(page);
  await openForm(page);
  expect(writes).toEqual([]);

  const name = 'Desk lamp';
  const response = page.waitForResponse(
    (item) => item.url().endsWith(api) && item.request().method() === 'POST',
  );
  await submit(page, ` ${name} `, '19.9');
  expect((await response).status()).toBe(201);
  const result = page.getByTestId('save-result');
  const saved = page.getByTestId('saved-products');
  await expect(result).toHaveText(`${name} was saved.`);
  await expect(saved.getByText(`${name} · $19.90`)).toHaveCount(1);

  const reread = page.waitForResponse(`**${api}`);
  await page.getByRole('button', { name: 'Reload list' }).click();
  await reread;
  await page.reload();
  await expect(saved.getByText(name)).toHaveCount(1);
  await page.waitForLoadState('networkidle');
  expect(writes).toHaveLength(1);
});

test('the form tells correctable errors apart from an unknown result', async ({
  page,
}) => {
  const writes = countWrites(page);
  await openForm(page);
  const result = page.getByTestId('save-result');
  await submit(page, '   ', '5');
  await expect(result).toHaveText('Check the name and the price.');
  await submit(page, 'Desk lamp', '5');
  await expect(result).toHaveText('Another product has this name.');

  // The server writes, but its answer never arrives.
  await page.route(`**${api}`, async (route) => {
    if (route.request().method() === 'POST') {
      await route.fetch();
      await route.abort('connectionreset');
    } else await route.continue();
  });
  await submit(page, 'Lost answer', '5');
  await expect(result).toContainText('We could not confirm the save.');
  await expect(
    page.getByTestId('saved-products').getByText('Lost answer'),
  ).toHaveCount(1);
  expect(writes).toHaveLength(3);
});

test('rejected requests never write', async ({ request }) => {
  const before = await (await request.get(api)).json();
  const valid = { name: 'Rejected', price: 1 };
  const json = JSON.stringify(valid);
  const cases = [
    [400, 'invalid_json', '{'],
    [400, 'invalid_body', JSON.stringify({ ...valid, price: '1' })],
    [415, 'unsupported_media_type', json, { 'content-type': 'text/plain' }],
    [413, 'body_too_large', JSON.stringify({ name: 'x'.repeat(2_000) })],
    [403, 'forbidden_origin', json, { origin: 'https://evil.example' }],
  ] as const;
  for (const [status, code, data, extra] of cases) {
    const response = await request.post(api, {
      headers: { ...headers, ...extra },
      data: Buffer.from(data),
    });
    expect(response.status(), code).toBe(status);
    expect((await response.json()).error.code).toBe(code);
  }
  expect(await (await request.get(api)).json()).toEqual(before);
});

test('a client over the limit gets 429 and does not write', async ({
  request,
}) => {
  const names: string[] = [];
  let limited;
  for (let i = 0; i <= 20 && !limited; i += 1) {
    const name = `Limited ${i}`;
    const response = await request.post(api, {
      headers,
      data: { name, price: 1 },
    });
    if (response.status() === 429) limited = response;
    else names.push(name);
  }
  expect(limited, 'a 429 within the limit of 20').toBeDefined();
  expect(Number(limited!.headers()['retry-after'])).toBeGreaterThan(0);
  const saved: { name: string }[] = await (await request.get(api)).json();
  expect(
    saved.map(({ name }) => name).filter((name) => name.startsWith('Limited')),
  ).toEqual(names);
});
