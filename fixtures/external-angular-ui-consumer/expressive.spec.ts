import { expect, type Page, test } from '@playwright/test';
import { join } from 'node:path';

const origin = 'http://ui-consumer.test';
const browserFiles = join(__dirname, 'dist/browser');

test.beforeEach(async ({ page }) => {
  await page.route(`${origin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: join(browserFiles, path === '/' ? 'index.html' : path),
    });
  });
  await page.goto(origin);
});

const region = (page: Page) =>
  page.getByRole('region', { name: 'Expressive behavior' });

test('switches NeuralThemeService motionScheme between standard and expressive', async ({
  page,
}) => {
  const toggle = region(page).getByRole('button', {
    name: 'Toggle expressive motion',
  });
  const status = region(page).getByRole('status', {
    name: 'Active motion scheme',
  });

  await expect(status).toHaveText('standard');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');

  await toggle.click();
  await expect(status).toHaveText('expressive');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute(
    'data-n-motion',
    'expressive',
  );
  await expect(page.locator('html')).toHaveClass(/n-motion-expressive/);

  await toggle.click();
  await expect(status).toHaveText('standard');
  await expect(page.locator('html')).toHaveAttribute(
    'data-n-motion',
    'standard',
  );
  await expect(page.locator('html')).not.toHaveClass(/n-motion-expressive/);
});

test('toggles connected NButtonGroup expressive selection and NExpressiveMorphDirective', async ({
  page,
}) => {
  const group = region(page).getByRole('group', { name: 'Expressive modes' });
  const spatial = group.getByRole('button', { name: 'Spatial mode' });
  const effects = group.getByRole('button', { name: 'Effects mode' });

  await expect(spatial).toHaveAttribute('aria-pressed', 'true');
  await expect(effects).toHaveAttribute('aria-pressed', 'false');
  await effects.click();
  await expect(spatial).toHaveAttribute('aria-pressed', 'false');
  await expect(effects).toHaveAttribute('aria-pressed', 'true');

  const pin = region(page).getByRole('button', { name: 'Pin morph' });
  await expect(pin).toHaveClass(/n-expressive-morph/);
  await expect(pin).toHaveAttribute('aria-pressed', 'false');
  await pin.click();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await expect(pin).toHaveClass(/is-selected/);

  const disabledMorph = region(page).getByTestId('disabled-morph');
  await expect(disabledMorph).not.toHaveClass(/n-expressive-morph/);
});

test('renders NShape silhouettes, dimensions, and accessible labels', async ({
  page,
}) => {
  const emblem = region(page).getByTestId('expressive-shape');
  await expect(emblem).toHaveAttribute('data-shape', 'clover');
  await expect(emblem.getByRole('img', { name: 'AI emblem' })).toBeVisible();
  const emblemBox = await emblem.boundingBox();
  expect(emblemBox!.width).toBe(76);
  expect(emblemBox!.height).toBe(76);

  const custom = region(page).getByTestId('custom-size-shape');
  await expect(custom).toHaveAttribute('data-shape', 'starburst');
  const customBox = await custom.boundingBox();
  expect(customBox!.width).toBe(64);
  expect(customBox!.height).toBe(64);
});

test('exposes accessible status for NMorphLoader and clamps NWavyProgress', async ({
  page,
}) => {
  const loader = region(page).getByRole('status', { name: 'Generating tokens' });
  await expect(loader).toBeVisible();
  await expect(loader.locator('path')).toHaveCount(4);

  const decorative = region(page).getByTestId('decorative-loader');
  await expect(decorative).toHaveAttribute('aria-hidden', 'true');

  const determinate = region(page).getByRole('progressbar', {
    name: 'Expressive build',
  });
  await expect(determinate).toHaveAttribute('aria-valuenow', '64');

  await region(page).getByRole('button', { name: 'Overfill progress' }).click();
  await expect(determinate).toHaveAttribute('aria-valuenow', '100');

  await region(page).getByRole('button', { name: 'Reset underflow' }).click();
  await expect(determinate).toHaveAttribute('aria-valuenow', '0');

  const indeterminate = region(page).getByRole('progressbar', {
    name: 'Streaming response',
  });
  await expect(indeterminate).toHaveAttribute('data-indeterminate', 'true');
  await expect(indeterminate).not.toHaveAttribute('aria-valuenow', /.+/);
});

test('renders NFloatingToolbar and computes deterministic spring linear() curves', async ({
  page,
}) => {
  const dock = region(page).getByRole('toolbar', { name: 'Expressive dock' });
  await expect(dock).toHaveAttribute('aria-orientation', 'horizontal');
  await expect(dock).toHaveClass(/n-floating-toolbar-host--vibrant/);
  await expect(
    dock.getByRole('button', { name: 'Dock action' }),
  ).toHaveClass(/n-expressive-morph/);

  const summary = await region(page)
    .getByRole('status', { name: 'Spring curve summary' })
    .textContent();
  expect(summary).toMatch(/^\d+ms:1\.\d{3}:true$/);
});
