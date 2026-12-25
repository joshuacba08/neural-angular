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
  page.getByRole('region', { name: 'Basics behavior' });

test('shows the subtitle of NAppBar without growing the bar', async ({
  page,
}) => {
  const bar = region(page).locator('n-app-bar');
  const title = bar.getByRole('heading', { level: 3 });
  const subtitle = bar.getByText('Updated two minutes ago');
  await expect(subtitle).toBeVisible();
  const [barBox, titleBox, subtitleBox] = await Promise.all(
    [bar, title, subtitle].map((part) => part.boundingBox()),
  );
  expect(barBox!.width).toBe(240);
  expect(subtitleBox!.y).toBeGreaterThanOrEqual(titleBox!.y + titleBox!.height);
  expect(subtitleBox!.x + subtitleBox!.width).toBeLessThanOrEqual(
    barBox!.x + barBox!.width,
  );
  expect(subtitleBox!.y + subtitleBox!.height).toBeLessThanOrEqual(
    barBox!.y + barBox!.height,
  );
});

test('names the badges of NBottomNav and limits their number', async ({
  page,
}) => {
  const nav = region(page).getByRole('navigation', { name: 'Sections' });
  const start = nav.getByRole('button', { name: 'Start 120 unread messages' });
  await expect(start.getByRole('img')).toHaveText('99+');
  const dot = nav
    .getByRole('button', { name: 'Find New results' })
    .getByRole('img');
  await expect(dot).toHaveText('');
  await expect(dot).toHaveCSS('width', '8px');
  await expect(
    nav
      .getByRole('button', { name: 'Me', exact: true })
      .locator('.n-bottom-nav-item__badge'),
  ).toHaveCount(0);
});

test('fills every placeholder of the NPaginator report', async ({ page }) => {
  await expect(
    region(page)
      .getByRole('navigation', { name: 'Many pages' })
      .getByText('1/1,200 · page 1 · 12,000 rows · {other}'),
  ).toBeVisible();
});

test('keeps the focus on the chosen page of NPaginator', async ({ page }) => {
  const pages = region(page).getByRole('navigation', { name: 'Many pages' });
  await pages.getByRole('button', { name: 'Page 6', exact: true }).focus();
  await page.keyboard.press('Enter');
  const chosen = pages.getByRole('button', { name: 'Page 6', exact: true });
  await expect(chosen).toHaveAttribute('aria-current', 'page');
  await expect(chosen).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(region(page).getByLabel('First record')).toHaveText('50');
});

test('fits NPaginator in one row on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const pages = region(page).getByRole('navigation', { name: 'Many pages' });
  const names = () =>
    pages
      .getByRole('button')
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getAttribute('aria-label')),
      );
  const oneRow = async () => {
    const rows = await pages
      .getByRole('button')
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getBoundingClientRect().top),
      );
    expect(new Set(rows).size).toBe(1);
  };
  expect(await names()).toEqual([
    'Previous page',
    'Page 1',
    'Page 2',
    'Page 1200',
    'Next page',
  ]);
  await oneRow();
  const jump = pages.getByRole('spinbutton');
  await jump.fill('600');
  await jump.press('Enter');
  await expect
    .poll(names)
    .toEqual([
      'Previous page',
      'Page 1',
      'Page 599',
      'Page 600',
      'Page 601',
      'Page 1200',
      'Next page',
    ]);
  await oneRow();
});

test('ignores a disabled NPaginator and keeps its focus', async ({ page }) => {
  const pages = region(page).getByRole('navigation', { name: 'Many pages' });
  const next = pages.getByRole('button', { name: 'Next page' });
  await region(page).getByRole('button', { name: 'Toggle loading' }).click();
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(next).toBeFocused();
  await pages.getByRole('button', { name: 'Page 3' }).click({ force: true });
  await expect(region(page).getByLabel('First record')).toHaveText('0');
  await expect(pages.getByRole('combobox')).toBeDisabled();
  await expect(pages.getByRole('spinbutton')).toBeDisabled();
});

test('describes the options of NRadioGroup and puts them in a row', async ({
  page,
}) => {
  const plan = region(page).getByRole('radiogroup', { name: 'Plan' });
  const free = plan.getByRole('radio', { name: 'Free', exact: true });
  const team = plan.getByRole('radio', { name: 'Team', exact: true });
  await expect(team).toHaveAccessibleDescription('For up to 10 people');
  await expect(plan.getByRole('radio', { name: 'Custom' })).not.toHaveAttribute(
    'aria-describedby',
  );
  expect((await team.boundingBox())!.x).toBeGreaterThan(
    (await free.boundingBox())!.x,
  );
  await plan.getByText('For up to 10 people').click();
  await expect(team).toBeChecked();
});

test('keeps the template classes with nClassNames', async ({ page }) => {
  const host = region(page).getByTestId('classes');
  const toggle = region(page).getByRole('button', { name: 'Toggle bindings' });
  await expect(host).toHaveClass('kept other added');
  await toggle.click();
  await expect(host).toHaveClass('kept other');
  await toggle.click();
  await expect(host).toHaveClass('kept other added');
});

test('adds and takes back every kind of value with nBind', async ({ page }) => {
  const host = region(page).getByTestId('bound');
  const presses = region(page).getByLabel('Bound presses');
  await expect(host).toHaveAttribute('title', 'From the object');
  await expect(host).toHaveAttribute('aria-pressed', 'false');
  await expect(host).toHaveAttribute('aria-busy', 'true');
  await expect(host).not.toHaveAttribute('hidden');
  await expect(host).toHaveClass('kept extra');
  await expect(host).toHaveCSS('color', 'rgb(9, 9, 9)');
  await expect(host).toHaveCSS('border-top-width', '7px');
  await expect(host).toHaveCSS('--app-gap', '12px');
  await host.click();
  await expect(presses).toHaveText('1');

  await region(page).getByRole('button', { name: 'Clear bindings' }).click();
  await expect(host).toHaveAttribute('title', 'From the template');
  await expect(host).not.toHaveAttribute('aria-pressed');
  await expect(host).toHaveClass('kept');
  await expect(host).toHaveCSS('color', 'rgb(1, 2, 3)');
  await expect(host).toHaveCSS('--app-gap', '');
  await host.click();
  await expect(presses).toHaveText('1');
});

test('does not run code from the text of nBind', async ({ page }) => {
  const link = region(page).getByTestId('bound-link');
  await expect(link).toHaveAttribute('data-env', 'test');
  await expect(link).not.toHaveAttribute('href');
  await expect(link).not.toHaveAttribute('onclick');
});
