import {
  devices,
  expect,
  type Locator,
  type Page,
  test,
} from '@playwright/test';
import { join } from 'node:path';

const origin = 'http://ui-consumer.test';
const browserFiles = join(__dirname, 'dist/browser');

test.use({ ...devices['Pixel 7'] });

test.beforeEach(async ({ page }) => {
  await page.route(`${origin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: join(browserFiles, path === '/' ? 'index.html' : path),
    });
  });
  await page.goto(origin);
});

test('drags NKnob and NSplitView with a finger without scrolling', async ({
  page,
}) => {
  const knob = page.getByRole('slider', { name: 'Standalone gain' });
  await expect(knob).toHaveAttribute('aria-valuenow', '15');
  const scrollBefore = await centerInView(page, knob);
  await touchDrag(page, knob, 0, -40);
  await expect(knob).toHaveAttribute('aria-valuenow', '35');
  await expect(page.getByLabel('Standalone gain value')).toHaveText('35');
  expect(await page.evaluate(() => scrollY)).toBe(scrollBefore);

  // A finger that touched the knob earlier must not keep changing it.
  await touchDrag(page, page.getByLabel('Standalone gain value'), 0, -10);
  await expect(knob).toHaveAttribute('aria-valuenow', '35');

  const gutter = page.getByRole('separator', { name: 'Resize editor' });
  const width = await gutter.evaluate(
    (element) => element.parentElement!.getBoundingClientRect().width,
  );
  await centerInView(page, gutter);
  await touchDrag(page, gutter, width * 0.1, 0);
  await expect(gutter).toHaveAttribute('aria-valuenow', '60');
});

for (const { name, role, label } of [
  { name: 'NKnob', role: 'slider', label: 'Standalone gain' },
  { name: 'NSplitView', role: 'separator', label: 'Resize editor' },
  { name: 'NSplitter', role: 'separator', label: 'Resize split panes' },
  { name: 'NImageCompare', role: 'slider', label: 'Image comparison position' },
] as const) {
  test(`does not lose the tap after a quick drag of ${name}`, async ({
    page,
  }) => {
    const handle = page.getByRole(role, { name: label }).first();
    const before = await handle.getAttribute('aria-valuenow');
    await centerInView(page, handle);
    await touchDrag(page, handle, 50, -50, { steps: 2 });
    await expect(handle).not.toHaveAttribute('aria-valuenow', before!);

    await expectNextTapToWork(page);
  });
}

test('swipes NCarousel with a finger and still scrolls the page over it', async ({
  page,
}) => {
  const slides = page
    .getByRole('region', { name: 'Releases' })
    .locator('.n-carousel__viewport');
  const current = page.getByLabel('Carousel page');
  await centerInView(page, slides);
  await touchDrag(page, slides, -90, 0);
  await expect(current).toHaveText('1');
  await touchDrag(page, slides, 90, 0);
  await expect(current).toHaveText('0');
  await touchDrag(page, slides, -90, 0, { steps: 2 });
  await expect(current).toHaveText('1');
  await expectNextTapToWork(page);

  await expectDragToScroll(page, slides);
  await expect(current).toHaveText('1');
});

test('scrolls the page over a disabled NKnob', async ({ page }) => {
  const dial = page.getByRole('slider', { name: 'State knob' });
  await page.getByRole('button', { name: 'Disable all' }).click();
  await expect(dial).toHaveAttribute('aria-disabled', 'true');
  await expectDragToScroll(page, dial);
});

test('keeps overlays out of the safe areas', async ({ page }) => {
  // Capacitor sets the same variables on Android.
  await page.addStyleTag({
    content: `:root {
      --safe-area-inset-top: 48px;
      --safe-area-inset-bottom: 34px;
      --safe-area-inset-right: 12px;
    }`,
  });
  const { height, width } = page.viewportSize()!;

  await page.getByRole('button', { name: 'Show filters' }).tap();
  const drawer = page.getByRole('dialog', { name: 'Filters' });
  await settled(drawer);
  const drawerBox = (await drawer.boundingBox())!;
  expect(drawerBox.y).toBe(0);
  expect(drawerBox.height).toBe(height);
  const close = (await drawer
    .getByRole('button', { name: 'Close' })
    .boundingBox())!;
  expect(close.y).toBeGreaterThanOrEqual(48);
  expect(close.x + close.width).toBeLessThanOrEqual(width - 12);
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);

  await page.getByRole('button', { name: 'Show settings' }).tap();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await dialog.getByRole('button', { name: 'Maximize' }).tap();
  await settled(dialog);
  const dialogBox = (await dialog.boundingBox())!;
  expect(dialogBox.y).toBeGreaterThanOrEqual(48);
  expect(dialogBox.y + dialogBox.height).toBeLessThanOrEqual(height - 34);
});

test('does not leave hover styles behind after a tap', async ({ page }) => {
  expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(
    false,
  );
  const toggle = page.getByRole('button', { name: 'Toggle chart' });
  const filter = () =>
    toggle.evaluate((element) => {
      const { filter, transform, boxShadow } = getComputedStyle(element);
      return { filter, transform, boxShadow };
    });
  const before = await filter();
  await toggle.tap();
  expect(await toggle.evaluate((element) => element.matches(':hover'))).toBe(
    true,
  );
  await expect.poll(filter).toEqual(before);
});

test('raises small controls to 44px only in the touch density', async ({
  page,
}) => {
  const button = page.getByRole('button', { name: 'Toggle chart' });
  const toggle = page.getByRole('switch').last();
  const slider = page.locator('.n-slider__input').first();
  const size = async (target: Locator) => {
    const { width, height } = (await target.boundingBox())!;
    return { width, height };
  };
  expect((await size(button)).height).toBe(40);
  expect((await size(slider)).height).toBe(20);
  expect(await size(toggle)).toEqual({ width: 36, height: 20 });

  await page.evaluate(() =>
    document.documentElement.classList.add('n-density-touch'),
  );
  expect((await size(button)).height).toBe(44);
  expect((await size(slider)).height).toBe(44);
  // The switch keeps its size, and the space around it reacts too.
  expect(await size(toggle)).toEqual({ width: 36, height: 20 });
  await centerInView(page, toggle);
  const reacts = await toggle.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return [-24, -20, 20, 24].map((offset) =>
      element.contains(
        document.elementFromPoint(left + width / 2, top + height / 2 + offset),
      ),
    );
  });
  expect(reacts).toEqual([false, true, true, false]);

  await page.getByRole('button', { name: 'Show filters' }).tap();
  const close = page
    .getByRole('dialog', { name: 'Filters' })
    .getByRole('button', { name: 'Close' });
  await settled(close);
  expect(await size(close)).toEqual({ width: 44, height: 44 });
});

test('drags a bottom sheet down to close it', async ({ page }) => {
  await page.addStyleTag({
    content: `:root {
      --safe-area-inset-top: 48px;
      --safe-area-inset-bottom: 34px;
    }`,
  });
  const { height, width } = page.viewportSize()!;
  const open = page.getByRole('button', { name: 'Share project' });
  const sheet = page.getByRole('dialog', { name: 'Share' });
  const title = sheet.getByRole('heading', { name: 'Share' });
  const log = page.getByLabel('Interaction log');

  await open.tap();
  await settled(sheet);
  const box = (await sheet.boundingBox())!;
  expect(box.x).toBe(0);
  expect(box.width).toBe(width);
  expect(box.y + box.height).toBe(height);
  // It is as tall as its content, and its actions stay over the system bar.
  expect(box.height).toBeLessThan(height / 2);
  const copy = (await sheet
    .getByRole('button', { name: 'Copy project link' })
    .boundingBox())!;
  expect(copy.y + copy.height).toBeLessThanOrEqual(height - 34);
  await expect(
    sheet.getByRole('button', { name: 'Close sheet' }),
  ).toBeFocused();

  // A short, slow drag returns it to its place.
  await touchDrag(page, title, 0, 40, { holdMs: 400 });
  await expect.poll(async () => (await sheet.boundingBox())!.y).toBe(box.y);
  await expect(log).not.toContainText('sheet hidden');

  // Past a third of its height it closes.
  await touchDrag(page, title, 0, box.height / 2, { holdMs: 400 });
  await expect(sheet).toHaveCount(0);
  await expect(log).toContainText('sheet hidden');
  await expect(open).toBeFocused();

  // A quick flick closes it earlier, and the next tap is not lost.
  await open.tap();
  await settled(sheet);
  await touchDrag(page, title, 0, 50, { steps: 2 });
  await expect(sheet).toHaveCount(0);

  // It never covers the status bar.
  await open.tap();
  await settled(sheet);
  await sheet
    .getByText('Anyone with the link')
    .evaluate((element) => (element.style.height = '3000px'));
  expect((await sheet.boundingBox())!.y).toBeGreaterThanOrEqual(48);
  await page.mouse.click(width / 2, 20);
  await expect(sheet).toHaveCount(0);
});

test('opens a bottom sheet from code and reports the result', async ({
  page,
}) => {
  const open = page.getByRole('button', { name: 'Choose region' });
  const sheet = page.getByRole('dialog', { name: 'Regions' });
  const log = page.getByLabel('Interaction log');
  await open.tap();
  await sheet.getByRole('button', { name: 'Madrid' }).tap();
  await expect(sheet).toHaveCount(0);
  await expect(log).toContainText('region Madrid');
  await open.tap();
  await settled(sheet);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(log).toContainText('region undefined');
});

const closedByHistory: [string, string, (page: Page) => Locator][] = [
  ['NBottomSheet', 'Share project', (page) => page.getByRole('dialog')],
  ['NDrawerComponent', 'Show filters', (page) => page.getByRole('dialog')],
  ['NDialogComponent', 'Show settings', (page) => page.getByRole('dialog')],
  ['NConfirmDialog', 'Delete project', (page) => page.getByRole('alertdialog')],
  ['NConfirmPopup', 'Archive', (page) => page.getByRole('alertdialog')],
  ['NPopoverComponent', 'Open popover', (page) => page.getByText('Copy link')],
  ['NMenu', 'Open menu', (page) => page.getByLabel('Popup actions')],
  [
    'NTieredMenu',
    'Open tiered menu',
    (page) => page.getByLabel('Tiered actions'),
  ],
  [
    'NContextMenu',
    'Open context menu',
    (page) => page.getByLabel('Context menu'),
  ],
];
for (const [component, trigger, find] of closedByHistory) {
  test(`opens ${component} again after the browser history closed it`, async ({
    page,
  }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(new Error(message.text()));
    });
    const open = page.getByRole('button', { name: trigger, exact: true });
    const overlay = find(page);
    await page.evaluate(() => history.pushState({}, '', '#open'));
    await open.tap();
    await expect(overlay).toBeVisible();
    await page.evaluate(() => history.back());
    await expect(overlay).toHaveCount(0);
    await open.tap();
    await expect(overlay).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('rejects a confirmation that the browser history closed', async ({
  page,
}) => {
  await page.evaluate(() => history.pushState({}, '', '#open'));
  await page.getByRole('button', { name: 'Delete project' }).tap();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.evaluate(() => history.back());
  await expect(page.getByLabel('Interaction log')).toHaveText('kept');
});

test('opens NContextMenu again after scrolling closed it', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  const open = page.getByRole('button', { name: 'Open context menu' });
  const menu = page.getByLabel('Context menu');
  await open.tap();
  await expect(menu).toBeVisible();
  await page.evaluate(() => scrollBy({ top: 40, behavior: 'instant' }));
  await expect(menu).toHaveCount(0);
  await open.tap();
  await expect(menu).toBeVisible();
  expect(errors).toEqual([]);
});

test('navigates with the app bar and the bottom navigation', async ({
  page,
}) => {
  await page.addStyleTag({
    content: `:root {
      --safe-area-inset-top: 48px;
      --safe-area-inset-bottom: 34px;
    }`,
  });
  const screen = page.getByLabel('Screen', { exact: true });
  const nav = page.getByRole('navigation', { name: 'Screens' });
  const inbox = nav.getByRole('button', { name: 'Inbox 3' });
  const profile = nav.getByRole('link', { name: 'Profile', exact: true });
  await expect(inbox).toHaveAttribute('aria-current', 'page');
  await profile.tap();
  await expect(screen).toHaveText('profile');
  await expect(profile).toHaveAttribute('aria-current', 'page');
  await expect(inbox).not.toHaveAttribute('aria-current');
  expect(page.url()).not.toContain('/profile');
  await expect(nav.getByRole('button', { name: 'Preferences' })).toBeDisabled();

  const bar = page.locator('n-app-bar').first();
  await expect(bar).not.toHaveAttribute('title');
  await expect(
    bar.getByRole('heading', { name: 'Inbox', level: 3 }),
  ).toBeVisible();
  await bar.getByRole('button', { name: 'Go back' }).tap();
  await expect(screen).toHaveText('back');
  expect((await bar.boundingBox())!.height).toBe(56 + 48 + 1);
  expect((await nav.boundingBox())!.height).toBe(56 + 34);
});

async function expectDragToScroll(page: Page, target: Locator) {
  await centerInView(page, target);
  const top = () => page.evaluate(() => visualViewport!.pageTop);
  const before = await top();
  await touchDrag(page, target, 0, -90);
  await expect.poll(top).toBeGreaterThan(before + 20);
}

/** After a quick drag the browser must not use up the next tap. */
async function expectNextTapToWork(page: Page) {
  await page.evaluate(() => {
    const button = document.createElement('button');
    button.textContent = 'Next tap';
    button.style.cssText =
      'position: fixed; inset: 0 auto auto 0; z-index: 9999; height: 48px';
    button.onclick = () => (button.textContent = 'Tapped');
    document.body.append(button);
  });
  await page.getByRole('button', { name: 'Next tap' }).tap();
  await expect(page.getByRole('button', { name: 'Tapped' })).toBeVisible();
}

/** Waits until the opening animation of an overlay is over. */
async function settled(target: Locator) {
  await expect(target).toBeVisible();
  await target.evaluate((element) =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => {
          const effect = animation.effect as KeyframeEffect;
          return effect.target?.contains(element);
        })
        .map((animation) => animation.finished),
    ),
  );
}

async function centerInView(page: Page, target: Locator) {
  await target.evaluate((element) =>
    element.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  return page.evaluate(() => scrollY);
}

/**
 * A real one-finger drag: the browser decides whether it scrolls the page. The
 * events carry their own times, so a slow machine does not change its speed.
 */
async function touchDrag(
  page: Page,
  target: Locator,
  dx: number,
  dy: number,
  { steps = 10, holdMs = 0 } = {},
) {
  const box = (await target.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const client = await page.context().newCDPSession(page);
  const frameMs = 16;
  let time = Date.now() - (steps + 1) * frameMs - holdMs;
  const send = (type: string, points: { x: number; y: number }[]) => {
    time += frameMs;
    return client.send('Input.dispatchTouchEvent', {
      type: type as 'touchStart',
      touchPoints: points,
      timestamp: time / 1000,
    });
  };
  await send('touchStart', [{ x, y }]);
  for (let step = 1; step <= steps; step++) {
    await send('touchMove', [
      { x: x + (dx * step) / steps, y: y + (dy * step) / steps },
    ]);
  }
  // Holding still before letting go means that it was not a flick.
  time += holdMs;
  await send('touchEnd', []);
  await client.detach();
}
