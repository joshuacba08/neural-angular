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
  page.getByRole('region', { name: 'Extra behavior' });

test('jumps over the sidebar with the skip button of NShell', async ({
  page,
}) => {
  const shell = region(page).getByTestId('shell');
  const skip = shell.getByRole('button', { name: 'Skip to content' });
  await skip.focus();
  await expect(skip).toBeInViewport();
  await skip.press('Enter');
  await page.keyboard.press('Tab');
  await expect(shell.getByRole('link', { name: 'Main link' })).toBeFocused();
});

test('gives NPageHeader the whole width without an icon', async ({ page }) => {
  const header = region(page).locator('.n-page-header');
  const body = header.locator('.n-page-header__body');
  const [outer, inner] = await Promise.all([
    header.boundingBox(),
    body.boundingBox(),
  ]);
  expect(inner!.width).toBeGreaterThan(outer!.width * 0.9);
});

test('names NCommandBar and sets the level of NEmptyState', async ({ page }) => {
  await expect(
    region(page).getByRole('group', { name: 'Row actions' }),
  ).toBeVisible();
  await expect(
    region(page).getByRole('heading', { name: 'Nothing yet', level: 2 }),
  ).toBeVisible();
});

test('says what the color of NStatusDot means', async ({ page }) => {
  await expect(
    region(page).getByRole('img', { name: 'Build passed' }),
  ).toBeVisible();
  const card = region(page).locator('n-data-card');
  await expect(card.getByRole('img', { name: 'Success' })).toBeVisible();
  await expect(card.getByRole('img', { name: 'Warning' })).toBeVisible();
});

test('names the progress of NMetricCard and NJobCard', async ({ page }) => {
  await expect(
    region(page).getByRole('progressbar', { name: 'Quota' }),
  ).toHaveAttribute('aria-valuenow', '40');
  await expect(
    region(page).getByRole('progressbar', { name: 'Export video' }),
  ).toHaveAttribute('aria-valuenow', '100');
  await expect(
    region(page)
      .locator('n-metric-card')
      .filter({ hasText: 'No bar' })
      .getByRole('progressbar'),
  ).toHaveCount(0);
});

test('announces the error of NFileCard', async ({ page }) => {
  const card = region(page).locator('n-file-card');
  await expect(card.getByRole('alert')).toHaveText('Upload failed');
  await expect(
    card.getByRole('group', { name: 'File actions: report.pdf' }),
  ).toBeVisible();
});

test('names the charts and keeps the bars inside', async ({ page }) => {
  const bars = region(page).getByRole('img', { name: 'Sales by day' });
  await expect(bars).toBeVisible();
  const heights = await bars
    .locator('rect')
    .evaluateAll((all) => all.map((bar) => Number(bar.getAttribute('height'))));
  expect(heights).toEqual([8, 64]);
  await expect(
    region(page).getByRole('img', { name: 'Trend of sales' }),
  ).toBeVisible();
  await expect(region(page).getByRole('img', { name: '70% used' })).toBeVisible();
  await expect(
    region(page).locator('.n-donut-chart__dot').first(),
  ).toHaveCSS('background-color', 'rgb(255, 0, 0)');
});

test('does not repeat the ids of the chart gradients', async ({ page }) => {
  const ids = await page
    .locator('linearGradient')
    .evaluateAll((all) => all.map((item) => item.id));
  expect(ids.length).toBeGreaterThan(5);
  expect(new Set(ids).size).toBe(ids.length);
});

test('announces NStreamingText when it ends', async ({ page }) => {
  const text = region(page).locator('n-streaming-text');
  await expect(text.locator('.n-streaming-text')).toHaveAttribute(
    'aria-busy',
    'true',
  );
  await expect(text.getByRole('status')).toHaveText('Streaming');
});

test('limits the level of NVoiceOrb', async ({ page }) => {
  await expect(
    region(page).locator('.n-voice-orb').first(),
  ).toHaveAttribute('style', /--n-voice-orb-level: 1/);
});

test('says who wrote each NChatMessage and its status', async ({ page }) => {
  await expect(
    region(page).getByRole('article').filter({ hasText: 'Hello from me' }),
  ).toContainText('You:');
  await expect(
    region(page).getByRole('article').filter({ hasText: 'Working on it' }),
  ).toContainText('Thinking');
});

test('follows new NChat messages unless the user reads older ones', async ({
  page,
}) => {
  const log = region(page).getByRole('log', { name: 'Support chat' });
  const answer = region(page).getByRole('button', { name: 'Add answer' });
  const latest = region(page).getByRole('button', {
    name: 'Go to the latest message',
  });
  const left = () =>
    log.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop);
  await expect.poll(left).toBeLessThan(2);
  await answer.press('Enter');
  await expect(log.getByText('Message 9')).toBeVisible();
  await expect.poll(left).toBeLessThan(2);
  await expect(latest).toHaveCount(0);

  await log.evaluate((el) => (el.scrollTop = 0));
  await expect(latest).toBeVisible();
  await answer.press('Enter');
  await expect(log.getByText('Message 10')).toBeAttached();
  expect(await log.evaluate((el) => el.scrollTop)).toBe(0);
  await latest.press('Enter');
  await expect.poll(left).toBeLessThan(2);
  await expect(log).toBeFocused();
  await expect(latest).toHaveCount(0);

  await log.evaluate((el) => (el.scrollTop = 0));
  await expect(latest).toBeVisible();
  await region(page).getByRole('button', { name: 'Add question' }).press('Enter');
  await expect.poll(left).toBeLessThan(2);
});

test('sends NPromptInput with Enter and stops the response', async ({ page }) => {
  const field = region(page).getByRole('textbox', { name: 'Chat prompt' });
  const sent = region(page).getByLabel('Sent prompt');
  await field.fill('One');
  await field.press('Shift+Enter');
  await field.pressSequentially('Two');
  await expect(sent).toHaveText('');
  await field.press('Enter');
  await expect(sent).toHaveText('One Two');
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();

  const stop = region(page).getByRole('button', { name: 'Stop', exact: true });
  await stop.click();
  await expect(stop).toHaveCount(0);
  await expect(
    region(page).getByRole('button', { name: 'Send', exact: true }),
  ).toBeDisabled();
});

test('does not cut the NMultiSelect panel and limits the selection', async ({
  page,
}) => {
  const trigger = region(page).getByRole('button', { name: /^Fruits/ });
  await trigger.click();
  const list = page.getByRole('listbox', { name: 'Fruits' });
  const plum = list.getByRole('option', { name: 'Plum' });
  await list.getByRole('option', { name: 'Apple' }).click();
  await expect(plum).not.toHaveAttribute('aria-disabled');
  await list.getByRole('option', { name: 'Pear' }).click();
  await expect(plum).toHaveAttribute('aria-disabled', 'true');
  await plum.click({ force: true });
  await expect(trigger).toHaveAccessibleDescription('2 selected');
  await page.keyboard.press('Escape');
  await expect(list).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Backspace');
  await expect(trigger).toHaveAccessibleDescription('1 selected');
});
