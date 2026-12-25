import { expect, type Locator, type Page, test } from '@playwright/test';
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
  page.getByRole('region', { name: 'Action behavior' });
const button = (page: Page, name: string) =>
  region(page).getByRole('button', { name, exact: true });
const log = (page: Page) => page.getByLabel('Action log', { exact: true });

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error('The element has no box');
  return found;
}

/** Opens the context menu. Scrolling closes it, so the scroll goes first. */
async function rightClick(page: Page, name: string) {
  const { x, y } = await button(page, name).evaluate(async (target) => {
    target.scrollIntoView({ block: 'center' });
    await new Promise((done) => setTimeout(done, 100));
    return target.getBoundingClientRect();
  });
  await page.mouse.click(x + 10, y + 10, { button: 'right' });
}

async function expectOnScreen(page: Page, locator: Locator) {
  await expect(async () => {
    const { x, y, width, height } = await box(locator);
    const screen = page.viewportSize() ?? { width: 0, height: 0 };
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(screen.width);
    expect(y + height).toBeLessThanOrEqual(screen.height);
  }).toPass({ timeout: 3000 });
}

/** Moves the pointer in small steps, as a hand does. */
async function glide(page: Page, from: Locator, to: Locator) {
  const start = await box(from);
  const end = await box(to);
  const y = start.y + start.height / 2;
  await page.mouse.move(start.x + start.width / 2, y);
  await page.mouse.move(end.x + end.width / 2, y, { steps: 40 });
}

test('does not emit clicks from a disabled NButton', async ({ page }) => {
  const { x, y, width, height } = await box(button(page, 'Frozen'));
  await page.mouse.click(x + width / 2, y + height / 2);
  await button(page, 'Save draft').click();
  await expect(log(page)).toHaveText('save | submit');
});

test('renders an NButton with href as a link', async ({ page }) => {
  const link = (name: string) =>
    region(page).getByRole('link', { name, exact: true });
  const plans = link('Plans');
  await expect(plans).toHaveAttribute('href', '#plans');
  await expect(plans).not.toHaveAttribute('target');
  await expect(plans).toHaveCSS('text-decoration-line', 'none');
  await expect(link('Docs')).toHaveAttribute('target', '_blank');
  const height = (await box(button(page, 'Not a link'))).height;
  expect((await box(plans)).height).toBe(height);

  await plans.click();
  await expect(page).toHaveURL(/#plans$/);
  await plans.press('Enter');
  await expect(log(page)).toHaveText('plans | plans');
});

test('does not open an NButton link that is disabled or loading', async ({
  page,
}) => {
  await expect(button(page, 'Closed')).toBeDisabled();
  await button(page, 'Closed').click({ force: true });

  const busy = region(page).getByRole('link', { name: 'Busy', exact: true });
  await expect(busy).toHaveAttribute('aria-busy', 'true');
  await busy.click({ force: true });
  await busy.press('Enter');
  await expect(busy).toBeFocused();
  await expect(page).not.toHaveURL(/#/);

  // The log only has the press that comes after the ignored ones.
  await region(page).getByRole('link', { name: 'Plans', exact: true }).click();
  await expect(log(page)).toHaveText('plans');
});

test('shows a ripple while an NButton is pressed', async ({ page }) => {
  const wave = button(page, 'Wave');
  const ink = page.locator('.n-ripple-ink');
  await wave.hover();
  await page.mouse.down();
  await expect(ink).toHaveCount(1);

  // It covers the button and stays until the release.
  await page.waitForTimeout(700);
  await expect(ink).toHaveCSS('opacity', '0.28');
  const pressed = await box(wave);
  const inkBox = await box(ink);
  expect(inkBox.x).toBeLessThanOrEqual(pressed.x);
  expect(inkBox.x + inkBox.width).toBeGreaterThanOrEqual(
    pressed.x + pressed.width,
  );
  await page.mouse.up();
  await expect(ink).toHaveCount(0);

  await button(page, 'Still').hover();
  await page.mouse.down();
  await expect(ink).toHaveCount(0);
  await page.mouse.up();
});

test('hides the ripple with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await button(page, 'Wave').hover();
  await page.mouse.down();
  await expect(page.locator('.n-ripple-ink')).toBeHidden();
  await page.mouse.up();
});

test('names NLoginButton after its provider', async ({ page }) => {
  await button(page, 'Continue with Google').click();
  await button(page, 'Continue with GitHub').click();
  await button(page, 'Sign up with Apple').click({ force: true });
  await expect(log(page)).toHaveText('google | github');
});

test('keeps the official design of the Claude button', async ({ page }) => {
  const light = button(page, 'Continue with Claude');
  // It keeps its text with iconOnly.
  await expect(light).toHaveText('Continue with Claude');
  await expect(light).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(light).toHaveCSS('color', 'rgb(20, 20, 19)');
  await expect(light).toHaveCSS('border-color', 'rgb(135, 134, 127)');
  await expect(light).toHaveCSS('border-radius', '8px');
  await expect(light).toHaveCSS('padding', '8px 12px');
  await expect(light).toHaveCSS('font-family', /^ui-sans-serif, system-ui/);
  await expect(light).toHaveCSS('font-size', '14px');
  await expect(light).toHaveCSS('font-weight', '500');
  expect((await box(light)).height).toBeCloseTo(40, 1);
  const logo = await box(light.locator('svg'));
  expect(logo.width).toBeCloseTo(20, 1);
  const label = await box(light.getByText('Continue with Claude'));
  expect(label.x - logo.x - logo.width).toBeCloseTo(10, 1);
  await light.hover();
  await expect(light).toHaveCSS('background-color', 'rgb(245, 244, 237)');
  await light.click();
  await expect(log(page)).toHaveText('claude');
  await expect(page.locator('.n-ripple-ink')).toHaveCount(0);

  // The dark theme uses the dark button, and the size scales every part.
  const dark = button(page, 'Sign in with Claude');
  await expect(dark).toHaveCSS('background-color', 'rgb(20, 20, 19)');
  await expect(dark).toHaveCSS('color', 'rgb(250, 249, 245)');
  await expect(dark).toHaveCSS('border-color', 'rgb(115, 114, 108)');
  expect((await box(dark)).height).toBeCloseTo(48, 1);
  expect((await box(dark.locator('svg'))).width).toBeCloseTo(24, 1);
});

test('keeps the focus on an NButton while it loads', async ({ page }) => {
  const save = button(page, 'Save draft');
  await save.press('Enter');
  await expect(save).toHaveAttribute('aria-busy', 'true');
  await expect(save).toBeFocused();
  await expect(save).toBeDisabled();
  await expect(log(page)).toHaveText('save | submit');

  // It ignores new presses, and Enter in the form.
  await page.keyboard.press('Enter');
  await save.click({ force: true });
  await page.getByLabel('Draft title').press('Enter');
  await expect(log(page)).toHaveText('save | submit');

  await button(page, 'Saved').click();
  await save.press('Enter');
  await expect(log(page)).toHaveText('save | submit | save | submit');
});

test('shows the focus of NSplitButton and keeps its menu on the screen', async ({
  page,
}) => {
  const main = button(page, 'Send');
  const caret = button(page, 'Send options');
  await button(page, 'Saved').focus();
  await page.keyboard.press('Tab');
  await expect(main).toBeFocused();
  await expect(main).not.toHaveCSS('outline-style', 'none');
  await page.keyboard.press('Tab');
  await expect(caret).not.toHaveCSS('outline-style', 'none');
  await page.keyboard.press('ArrowDown');
  const menu = page.getByRole('menu', { name: 'Send options' });
  await expect(menu.getByRole('menuitem').first()).toBeFocused();
  await expectOnScreen(page, menu);
});

test('closes NSpeedDial after an action and from outside', async ({ page }) => {
  const dial = button(page, 'Page actions');
  await dial.press('Enter');
  await button(page, 'Duplicate page').press('Enter');
  await expect(log(page)).toHaveText('duplicate');
  await expect(dial).toHaveAttribute('aria-expanded', 'false');
  await expect(dial).toBeFocused();

  await dial.click();
  await expect(dial).toHaveAttribute('aria-expanded', 'true');
  await page.getByLabel('Draft title').click();
  await expect(dial).toHaveAttribute('aria-expanded', 'false');
});

test('announces the popup of NMenu on its trigger', async ({ page }) => {
  const trigger = button(page, 'Popup files');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const menu = page.getByRole('menu', { name: 'Files popup' });
  await expect(menu.getByRole('menuitem', { name: 'Home' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('scrolls an NMenu popup that is taller than the screen', async ({
  page,
}) => {
  await button(page, 'Long popup').press('Enter');
  const menu = page.getByRole('menu', { name: 'Long list' });
  await expect(
    menu.getByRole('menuitem', { name: 'Entry 1', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('End');
  const last = menu.getByRole('menuitem', { name: 'Entry 60' });
  await expect(last).toBeFocused();
  await expectOnScreen(page, last);
  await expectOnScreen(page, page.locator('.n-menu--popup'));
});

test('reaches the submenu of NContextMenu with the pointer', async ({
  page,
}) => {
  await rightClick(page, 'Right click here');
  const menu = page.getByRole('menu', { name: 'File context' });
  const file = menu.getByRole('menuitem', { name: 'File' });
  await file.hover();
  const created = menu.getByRole('menuitem', { name: 'New' });
  await expect(created).toBeVisible();
  await glide(page, file, created);
  await expect(created).toBeVisible();

  // A click on an entry opened with the pointer keeps it open.
  await file.click();
  await expect(created).toBeVisible();

  // Another right click closes it, without the menu of the browser.
  await page.evaluate(() => {
    document.addEventListener('contextmenu', (event) => {
      document.body.dataset['native'] = String(!event.defaultPrevented);
    });
  });
  await page.mouse.click(4, 4, { button: 'right' });
  await expect(menu).toHaveCount(0);
  await expect(page.locator('body')).toHaveAttribute('data-native', 'false');
});

for (const [name, open] of [
  ['NContextMenu', (page: Page) => rightClick(page, 'Right click at the edge')],
  [
    'NTieredMenu',
    async (page: Page) => {
      await region(page)
        .locator('n-tiered-menu')
        .last()
        .scrollIntoViewIfNeeded();
    },
  ],
] as const) {
  test(`opens the submenus of ${name} on the screen`, async ({ page }) => {
    await open(page);
    const menu = page.getByRole('menu', {
      name: name === 'NContextMenu' ? 'File context' : 'Edge tiers',
    });
    const file = menu.getByRole('menuitem', { name: 'File', exact: true });
    await file.hover();
    const submenu = page.getByRole('menu', { name: 'File', exact: true });
    await expectOnScreen(page, submenu);
    const created = submenu.getByRole('menuitem', { name: 'New' });
    await glide(page, file, created);
    await expect(created).toBeVisible();
    await expect(created).toBeInViewport({ ratio: 1 });
  });
}

test('opens the panels of NMenubar on the screen and follows the pointer', async ({
  page,
}) => {
  const bar = region(page).locator('n-menubar');
  const item = (name: string) =>
    bar.getByRole('menuitem', { name, exact: true });
  await item('Edit').click();
  await expect(item('Undo')).toBeVisible();
  await expectOnScreen(page, bar.getByRole('menu'));
  await item('File').hover();
  await expect(item('New')).toBeVisible();
  await expect(item('Undo')).toHaveCount(0);
});

test('fits the panel of NMegaMenu on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  const shop = region(page).locator('n-mega-menu');
  await shop.getByRole('menuitem', { name: 'Services' }).click();
  await expectOnScreen(page, shop.locator('.n-mega-menu__panel'));
  await shop.getByRole('menuitem', { name: 'Products' }).click();
  await expectOnScreen(page, shop.locator('.n-mega-menu__panel'));
});

test('dims the disabled entries of every menu', async ({ page }) => {
  await button(page, 'Tiered popup').click();
  const locked = [
    page
      .getByRole('menu', { name: 'File tiers' })
      .getByRole('menuitem', { name: 'Locked' }),
    region(page).locator('n-menubar').getByRole('menuitem', { name: 'Locked' }),
    region(page)
      .locator('n-mega-menu')
      .getByRole('menuitem', { name: 'Offers' }),
  ];
  for (const entry of locked) {
    await expect(entry).toHaveCSS('opacity', '0.4');
    await expect(entry).toHaveCSS('cursor', 'not-allowed');
  }
});

test('shows the names of a left NDock beside it', async ({ page }) => {
  const dock = region(page).locator('n-dock');
  const file = dock.getByRole('menuitem', { name: 'File' });
  await file.hover();
  const name = file.locator('.n-dock__tooltip');
  await expect(name).toHaveCSS('opacity', '1');
  await expect(async () => {
    const icon = await box(file);
    expect((await box(name)).x).toBeGreaterThanOrEqual(icon.x + icon.width);
  }).toPass({ timeout: 3000 });
});

test('shrinks NSidebar to icons that keep their names', async ({ page }) => {
  const rail = page.getByRole('navigation', { name: 'Small rail' });
  const home = rail.getByRole('link', { name: 'Rail home' });
  await expect(home).toBeVisible();
  const label = await box(home.locator('.n-sidebar-item__label'));
  expect(label.width).toBeLessThanOrEqual(1);
  const link = await box(home);
  const icon = await box(home.locator('n-icon'));
  expect(
    Math.abs(link.x + link.width / 2 - (icon.x + icon.width / 2)),
  ).toBeLessThan(2);

  await home.click();
  await expect(log(page)).toHaveText('rail');
  expect(new URL(page.url()).hash).toBe('');
});

test('filters, scrolls and points in NCommandPalette', async ({ page }) => {
  await button(page, 'Show commands').click();
  const search = page.getByRole('combobox', { name: 'Find a command' });
  const option = (name: string) =>
    page.getByRole('option', { name, exact: true });
  const list = page.getByRole('listbox', { name: 'Find a command' });
  await expect(search).toBeFocused();

  // The active command is always in sight.
  for (let step = 0; step < 12; step += 1)
    await page.keyboard.press('ArrowDown');
  await expect(option('Command 12')).toHaveAttribute('aria-selected', 'true');
  await expect(async () => {
    const outer = await box(list);
    const active = await box(option('Command 12'));
    expect(active.y + active.height).toBeLessThanOrEqual(
      outer.y + outer.height,
    );
  }).toPass({ timeout: 2000 });

  // The pointer moves the same highlight, and a press keeps the focus.
  await option('Command 10').hover();
  await expect(option('Command 10')).toHaveAttribute('aria-selected', 'true');
  await expect(list.locator('[aria-selected="true"]')).toHaveCount(1);
  await option('Command 10').click();
  await expect(log(page)).toHaveText('Command 10');
  await expect(search).toBeFocused();

  await search.fill('CONFIGURACION');
  await expect(list.getByRole('option')).toHaveText(['Abrir configuración']);
  await search.fill('nothing like this');
  await expect(page.getByText('No matching items')).toBeVisible();

  // Commands that arrive later follow the search too.
  await search.fill('command 7');
  await button(page, 'Load more commands').click();
  await expect(list.getByRole('option')).toHaveText(['Command 7']);
});

test.describe('with touch', () => {
  test.use({ hasTouch: true });

  test('opens submenus with a tap', async ({ page }) => {
    await button(page, 'Tiered popup').tap();
    const tiers = page.getByRole('menu', { name: 'File tiers' });
    await tiers.getByRole('menuitem', { name: 'File' }).tap();
    await expect(tiers.getByRole('menuitem', { name: 'New' })).toBeVisible();
    await tiers.getByRole('menuitem', { name: 'File' }).tap();
    await expect(tiers.getByRole('menuitem', { name: 'New' })).toHaveCount(0);
    await page.keyboard.press('Escape');

    await rightClick(page, 'Right click here');
    const context = page.getByRole('menu', { name: 'File context' });
    await context.getByRole('menuitem', { name: 'File' }).tap();
    await expect(context.getByRole('menuitem', { name: 'New' })).toBeVisible();
  });
});
