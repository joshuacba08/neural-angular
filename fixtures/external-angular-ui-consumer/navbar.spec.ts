import { expect, type Locator, type Page, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const origin = 'http://ui-consumer.test';
const browserFiles = join(__dirname, 'dist/browser');
const pageErrors: string[] = [];

test.beforeEach(async ({ page }) => {
  pageErrors.length = 0;
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.route(`${origin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: join(browserFiles, path === '/' ? 'index.html' : path),
    });
  });
  await page.goto(origin);
});

test.afterEach(() => expect(pageErrors).toEqual([]));

const region = (page: Page) => page.getByRole('region', { name: 'Navbar' });
const navbar = (page: Page) =>
  region(page).getByRole('navigation', { name: 'Site' });
const link = (page: Page, name: string) =>
  navbar(page).getByRole('link', { name });
const go = (page: Page, path: string) =>
  region(page)
    .getByRole('button', { name: `Go ${path}`, exact: true })
    .click();
const current = (page: Page) => navbar(page).locator('[aria-current]');

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error('The element has no box');
  return found;
}

/** The indicator covers the item, also after its animation. */
async function expectIndicatorOn(page: Page, item: Locator) {
  const indicator = navbar(page).locator('.n-navbar__indicator');
  await expect(indicator).toHaveCSS('opacity', '1');
  await expect(async () => {
    const [a, b] = [await box(indicator), await box(item)];
    for (const side of ['x', 'y', 'width', 'height'] as const) {
      expect(Math.abs(a[side] - b[side])).toBeLessThanOrEqual(1);
    }
  }).toPass();
}

test('marks the current link in the HTML of the server', () => {
  const html = readFileSync(join(browserFiles, 'index.html'), 'utf8');
  const site = html.slice(html.indexOf('aria-label="Site"'));
  const links = site.slice(0, site.indexOf('</nav>')).match(/<a [^>]*>/g) ?? [];
  const marked = links.filter((tag) => tag.includes('aria-current'));
  expect(marked).toHaveLength(1);
  expect(marked[0]).toContain('aria-current="page"');
  expect(marked[0]).toContain('href="/"');
  expect(marked[0]).toContain('n-navbar-item--still');
});

test('follows the URL of the router', async ({ page }) => {
  await expect(current(page)).toHaveText('Home');
  await link(page, 'Docs').click();
  await expect(page).toHaveURL(`${origin}/docs`);
  await expect(current(page)).toHaveText('Docs');
  await expect(current(page)).toHaveAttribute('aria-current', 'page');
  await link(page, 'Blog').click();
  await expect(current(page)).toHaveText('Blog');
  await page.goBack();
  await expect(current(page)).toHaveText('Docs');
  await page.goBack();
  await expect(current(page)).toHaveText('Home');
});

test('chooses the closest link, and only one', async ({ page }) => {
  // Below a link, but not its own page.
  await go(page, '/docs/start');
  await expect(current(page)).toHaveText('Docs');
  await expect(current(page)).toHaveAttribute('aria-current', 'true');
  await go(page, '/docs/api/button?tab=1#inputs');
  await expect(current(page)).toHaveText('API');
  // Neither a part of a word nor the home page match.
  await go(page, '/docs-old');
  await expect(current(page)).toHaveCount(0);
  await expect(navbar(page).locator('.n-navbar__indicator')).toHaveCSS(
    'opacity',
    '0',
  );
  await go(page, '/blog/post');
  await expect(current(page)).toHaveCount(0);
  // The query parameters of the link have to be in the URL.
  await go(page, '/tasks');
  await expect(current(page)).toHaveCount(0);
  await go(page, '/tasks?view=mine&page=2');
  await expect(current(page)).toContainText('Tasks');
});

test('notices when a link changes its address', async ({ page }) => {
  await go(page, '/docs/guides');
  await expect(current(page)).toHaveText('Docs');
  await region(page).getByRole('button', { name: 'Move API' }).click();
  await expect(current(page)).toHaveText('API');
  await expectIndicatorOn(page, link(page, 'API'));
});

test('slides the indicator to the current link', async ({ page }) => {
  await expectIndicatorOn(page, link(page, 'Home'));
  const indicator = navbar(page).locator('.n-navbar__indicator');
  await indicator.evaluate((element) => {
    const seen = ((window as unknown as { seen: string[] }).seen = []);
    element.addEventListener('transitionrun', (event) =>
      (seen as string[]).push((event as TransitionEvent).propertyName),
    );
  });
  const transitions = () =>
    page.evaluate(() => (window as unknown as { seen: string[] }).seen);

  await link(page, 'Blog').click();
  await expectIndicatorOn(page, link(page, 'Blog'));
  expect(await transitions()).toEqual(
    expect.arrayContaining(['left', 'right']),
  );
  await expect(indicator).not.toHaveClass(/--back/);
  await link(page, 'Docs').click();
  await expectIndicatorOn(page, link(page, 'Docs'));
  await expect(indicator).toHaveClass(/--back/);

  await region(page).getByRole('button', { name: 'Pill navbar' }).click();
  await expectIndicatorOn(page, link(page, 'Docs'));
});

test('does not animate the indicator with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await link(page, 'Blog').click();
  await expect(current(page)).toHaveText('Blog');
  await expect(navbar(page).locator('.n-navbar__indicator')).toHaveCSS(
    'transition-property',
    'none',
  );
});

test('puts the links in a menu when the bar is narrow', async ({ page }) => {
  const toggle = navbar(page).getByRole('button', { name: 'Menu' });
  const open = region(page).getByRole('status', { name: 'Navbar open' });
  await expect(toggle).toBeHidden();
  await region(page).getByRole('button', { name: 'Narrow navbar' }).click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(link(page, 'Docs')).toBeHidden();
  await expect(
    navbar(page).getByRole('button', { name: 'Sign in' }),
  ).toBeVisible();

  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(link(page, 'Docs')).toBeVisible();
  await expect(open).toHaveText('true');
  await expectIndicatorOn(page, link(page, 'Home'));

  // Escape gives the focus back to the button.
  await link(page, 'Docs').focus();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(link(page, 'Docs')).toBeHidden();

  // It closes when the page changes, and with a press outside of it.
  await toggle.click();
  await link(page, 'Docs').click();
  await expect(open).toHaveText('false');
  await expect(page).toHaveURL(`${origin}/docs`);
  await toggle.click();
  await expectIndicatorOn(page, link(page, 'Docs'));
  await open.dispatchEvent('pointerdown');
  await expect(open).toHaveText('false');
});

test('works with buttons and without a URL', async ({ page }) => {
  const views = region(page).getByRole('navigation', { name: 'Views' });
  const active = views.locator('[aria-current="page"]');
  await expect(active).toHaveText('List');
  await views.getByRole('button', { name: 'Board' }).click();
  await expect(active).toHaveText('Board');
  await expect(views.getByRole('button', { name: 'Old' })).toBeDisabled();
  await expect(views.getByRole('button', { name: 'Menu' })).toHaveCount(0);
});

test('keeps the menu open after the first navigation', async ({ page }) => {
  const bar = region(page).getByRole('navigation', {
    name: 'Open from the start',
  });
  await expect(bar.getByRole('button', { name: 'Menu' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(bar.getByRole('link', { name: 'Start' })).toBeVisible();
});
