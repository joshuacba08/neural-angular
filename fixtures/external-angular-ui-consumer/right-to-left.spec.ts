import { expect, type Locator, type Page, test } from '@playwright/test';
import { join } from 'node:path';

const origin = 'http://ui-consumer.test';
const browserFiles = join(__dirname, 'dist/browser');
const pageErrors: string[] = [];

test.beforeEach(async ({ page }) => {
  pageErrors.length = 0;
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route(`${origin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: join(browserFiles, path === '/' ? 'index.html' : path),
    });
  });
  await page.goto(origin);
});

test.afterEach(() => expect(pageErrors).toEqual([]));

const region = (page: Page) =>
  page.getByRole('region', { name: 'Right to left' });
const mark = (page: Page, name: string) =>
  region(page).locator(`[data-rtl="${name}"]`);

async function box(locator: Locator) {
  await expect(locator).toBeVisible();
  const { x, y, width, height } = (await locator.boundingBox())!;
  return { left: x, right: x + width, top: y, bottom: y + height, width };
}

/** The key moves to the item that the user sees on that side. */
test.describe('arrow keys', () => {
  test('of tabs', async ({ page }) => {
    const tabs = region(page).getByRole('tablist', { name: 'RTL tabs' });
    const first = tabs.getByRole('tab', { name: 'First' });
    const second = tabs.getByRole('tab', { name: 'Second' });
    expect((await box(second)).right).toBeLessThanOrEqual(
      (await box(first)).left + 1,
    );
    await first.click();
    await page.keyboard.press('ArrowLeft');
    await expect(second).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(first).toBeFocused();
  });

  test('of the calendar', async ({ page }) => {
    const calendar = region(page).locator('n-datepicker');
    const day = (label: string) =>
      calendar.getByRole('button', { name: label });
    const today = day('May 13');
    const next = day('May 14');
    expect((await box(next)).right).toBeLessThanOrEqual(
      (await box(today)).left + 1,
    );
    await today.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(next).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(today).toBeFocused();
  });

  test('of the tree', async ({ page }) => {
    const tree = region(page).getByRole('tree', { name: 'RTL tree' });
    const source = tree.getByRole('treeitem', { name: 'Source' });
    await source.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(source).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(tree.getByRole('treeitem', { name: 'App' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(source).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(source).toHaveAttribute('aria-expanded', 'false');
  });

  test('of the slider', async ({ page }) => {
    const slider = region(page).getByRole('slider', { name: 'RTL slider' });
    await slider.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(slider).toHaveValue('21');
  });

  test('of the panes', async ({ page }) => {
    const handle = region(page).getByRole('separator', { name: 'RTL panes' });
    const before = await box(mark(page, 'first'));
    await handle.focus();
    await page.keyboard.press('ArrowLeft');
    await expect
      .poll(async () => (await box(mark(page, 'first'))).width)
      .toBeGreaterThan(before.width);
  });

  test('of a menu bar and its menus', async ({ page }) => {
    const bar = region(page).getByRole('navigation', { name: 'RTL bar' });
    const share = bar.getByRole('menuitem', { name: 'Share' });
    await share.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(bar.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(share).toBeFocused();
  });

  test('of nested menus', async ({ page }) => {
    const share = region(page)
      .locator('n-tiered-menu')
      .getByRole('menuitem', { name: 'Share' });
    await share.focus();
    await page.keyboard.press('ArrowLeft');
    const link = page.getByRole('menuitem', { name: 'Link' });
    await expect(link).toBeFocused();
    expect((await box(link)).right).toBeLessThanOrEqual(
      (await box(share)).left + 1,
    );
    await page.keyboard.press('ArrowRight');
    await expect(share).toBeFocused();
    await expect(link).toHaveCount(0);
  });
});

test('dragging the divider follows the pointer', async ({ page }) => {
  const handle = region(page).getByRole('separator', { name: 'RTL panes' });
  await handle.scrollIntoViewIfNeeded();
  const first = await box(mark(page, 'first'));
  const second = await box(mark(page, 'second'));
  expect(second.right).toBeLessThanOrEqual(first.left + 1);
  const at = await box(handle);
  const y = (at.top + at.bottom) / 2;
  await page.mouse.move((at.left + at.right) / 2, y);
  await page.mouse.down();
  await page.mouse.move((at.left + at.right) / 2 - 60, y, { steps: 4 });
  await page.mouse.up();
  const moved = await box(handle);
  expect(Math.abs(at.left - 60 - moved.left)).toBeLessThan(6);
});

test('a carousel goes to the next page with a swipe to the right', async ({
  page,
}) => {
  const carousel = region(page).locator('n-carousel');
  const view = carousel.locator('.n-carousel__viewport');
  await view.scrollIntoViewIfNeeded();
  const area = await box(view);
  const y = (area.top + area.bottom) / 2;
  await expect(carousel.getByText('One', { exact: true })).toBeInViewport();
  await page.mouse.move(area.left + 60, y);
  await page.mouse.down();
  await page.mouse.move(area.left + 220, y, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByLabel('RTL page')).toHaveText('1');
  const two = await box(carousel.getByText('Two', { exact: true }));
  expect(two.left).toBeGreaterThanOrEqual(area.left - 1);
  expect(two.right).toBeLessThanOrEqual(area.right + 1);
});

test('a gallery puts its thumbnails at the start', async ({ page }) => {
  const gallery = region(page).locator('n-gallery');
  const thumbs = await box(gallery.locator('.n-gallery__thumbs').first());
  const all = await box(gallery);
  expect(all.right - thumbs.right).toBeLessThan(20);
});

test('icons that point to a side turn, and the others do not', async ({
  page,
}) => {
  const turned = (name: string) =>
    mark(page, name).evaluate(
      (icon) =>
        [icon, ...icon.querySelectorAll('*')].filter((element) =>
          getComputedStyle(element).transform.startsWith('matrix(-1'),
        ).length,
    );
  expect(await turned('chevron')).toBe(1);
  expect(await turned('arrow')).toBe(1);
  expect(await turned('turned')).toBe(1);
  expect(await turned('fixed')).toBe(0);
  expect(await turned('plain')).toBe(0);
});

test('the switch and the progress bar fill from the right', async ({
  page,
}) => {
  const track = region(page).locator('.n-switch__track, n-switch').last();
  const handle = region(page).locator('.n-switch__handle');
  const off = await box(handle);
  await region(page).getByRole('switch', { name: 'RTL switch' }).click();
  await expect
    .poll(async () => (await box(handle)).left)
    .toBeLessThan(off.left - 8);
  expect((await box(handle)).left).toBeGreaterThanOrEqual(
    (await box(track)).left,
  );
  const bar = region(page).getByRole('progressbar', { name: 'RTL progress' });
  const fill = await box(bar.locator('.n-progress__bar, .n-progress__fill'));
  expect((await box(bar)).right - fill.right).toBeLessThan(3);
});

test('numbers, codes and shortcuts keep their order', async ({ page }) => {
  // The x of each character shows the order that the user reads.
  const reads = (locator: Locator) =>
    locator.evaluate((element) => {
      const node = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      const letters: { text: string; x: number }[] = [];
      while (node.nextNode()) {
        const text = node.currentNode.textContent ?? '';
        for (let index = 0; index < text.length; index++) {
          if (!text[index].trim()) continue;
          const range = document.createRange();
          range.setStart(node.currentNode, index);
          range.setEnd(node.currentNode, index + 1);
          letters.push({
            text: text[index],
            x: range.getBoundingClientRect().x,
          });
        }
      }
      return letters
        .sort((a, b) => a.x - b.x)
        .map(({ text }) => text)
        .join('');
    });
  expect(await reads(region(page).locator('.n-rating__value'))).toBe('4/5');
  expect(await reads(region(page).locator('.n-badge-notification'))).toBe(
    '99+',
  );
  expect(
    await reads(region(page).locator('.n-tiered-menu__shortcut').first()),
  ).toBe('Ctrl+S');
  await expect(
    region(page).getByRole('spinbutton', { name: 'RTL number' }),
  ).toHaveCSS('direction', 'ltr');
  const digits = region(page).locator('.n-otp__box');
  expect((await box(digits.nth(0))).left).toBeLessThan(
    (await box(digits.nth(1))).left,
  );
});

test.describe('panels next to their button', () => {
  // `start` is the right side here. `left` and `right` never change.
  const expected = {
    start: 'right',
    end: 'left',
    left: 'left',
    right: 'right',
  };
  for (const [position, side] of Object.entries(expected)) {
    test(`at ${position}`, async ({ page }) => {
      const check = async (button: Locator, panel: Locator) => {
        const from = await box(button);
        const to = await box(panel);
        if (side === 'right') {
          expect(to.left).toBeGreaterThanOrEqual(from.right);
        } else {
          expect(to.right).toBeLessThanOrEqual(from.left);
        }
      };
      const tip = region(page).getByRole('button', {
        name: `RTL tip ${position}`,
      });
      await tip.hover();
      const bubble = page.getByRole('tooltip');
      await check(tip, bubble);
      await expect(bubble).toHaveCSS('direction', 'rtl');
      const info = region(page).getByRole('button', {
        name: `RTL info ${position}`,
      });
      await info.click();
      await check(info, page.getByText(`Info ${position}`, { exact: true }));
    });

    test(`drawer at ${position}`, async ({ page }) => {
      await region(page)
        .getByRole('button', { name: `RTL drawer ${position}` })
        .click();
      const panel = page.getByRole('dialog', { name: 'RTL drawer' });
      const { left, right } = await box(panel);
      const width = page.viewportSize()!.width;
      expect(side === 'left' ? left : width - right).toBeLessThan(2);
      await expect(panel).toHaveCSS('direction', 'rtl');
    });
  }
});

test('a drawer without a position opens at the end', async ({ page }) => {
  await region(page).getByRole('button', { name: 'RTL drawer usual' }).click();
  const panel = page.getByRole('dialog', { name: 'RTL usual' });
  expect((await box(panel)).left).toBeLessThan(2);
});

test('a dialog opens in the corner where the text starts', async ({ page }) => {
  await region(page).getByRole('button', { name: 'RTL dialog' }).click();
  const panel = await box(page.getByRole('dialog', { name: 'RTL corner' }));
  const width = page.viewportSize()!.width;
  expect(width - panel.right).toBeLessThan(40);
  expect(panel.top).toBeLessThan(40);
});

test('a list opens under its field, with the text at the right', async ({
  page,
}) => {
  const field = region(page).getByRole('combobox', { name: 'RTL plan' });
  await field.click();
  const list = page.getByRole('listbox', { name: 'RTL plan' });
  await expect(list).toHaveCSS('direction', 'rtl');
  const from = await box(field);
  const to = await box(list);
  expect(Math.abs(from.right - to.right)).toBeLessThan(12);
});

test('a context menu opens toward the left of the pointer', async ({
  page,
}) => {
  const target = mark(page, 'target');
  await target.scrollIntoViewIfNeeded();
  const area = await box(target);
  const x = (area.left + area.right) / 2;
  await page.mouse.click(x, area.top + 4, { button: 'right' });
  const menu = await box(page.getByRole('menu', { name: 'RTL context' }));
  expect(menu.right).toBeLessThan(x + 12);
  expect(menu.right).toBeGreaterThan(x - 12);
});

test('messages of `n-toast` appear at the end', async ({ page }) => {
  await region(page).getByRole('button', { name: 'RTL message' }).click();
  const message = await box(page.locator('.n-toast', { hasText: 'RTL saved' }));
  expect(message.left).toBeLessThan(40);
});

test.describe('services follow the page', () => {
  for (const direction of ['ltr', 'rtl']) {
    test(direction, async ({ page }) => {
      await page.evaluate((dir) => {
        document.documentElement.dir = dir;
      }, direction);
      const width = page.viewportSize()!.width;
      const gap = ({ left, right }: { left: number; right: number }) =>
        direction === 'rtl' ? left : width - right;
      await page.getByRole('button', { name: 'RTL toast' }).click();
      const notice = page.locator('.n-toast', { hasText: 'RTL notice' });
      expect(gap(await box(notice))).toBeLessThan(40);
      await page.getByRole('button', { name: 'RTL service drawer' }).click();
      const drawer = page.getByRole('dialog', { name: 'RTL service' });
      expect(gap(await box(drawer))).toBeLessThan(2);
      await expect(drawer).toHaveCSS('direction', direction);
    });
  }
});

test('nothing overflows when the page turns', async ({ page }) => {
  // Elements that go out of their region in one direction but not in the other.
  const outside = () =>
    page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      return [...document.querySelectorAll('section')].flatMap((section) => {
        const area = section.getBoundingClientRect();
        return [...section.querySelectorAll('*')]
          .filter((element) => {
            const rect = element.getBoundingClientRect();
            return (
              rect.width > 0 &&
              element.checkVisibility({
                opacityProperty: true,
                visibilityProperty: true,
              }) &&
              (rect.left < Math.min(area.left, 0) - 2 ||
                rect.right > Math.max(area.right, width) + 2)
            );
          })
          .map(
            (element) =>
              `${section.getAttribute('aria-label')}: ${element.localName}.${element.classList[0]}`,
          );
      });
    });
  await page.evaluate(() => (document.documentElement.dir = 'ltr'));
  const before = new Set(await outside());
  await page.evaluate(() => (document.documentElement.dir = 'rtl'));
  await expect
    .poll(async () => (await outside()).filter((name) => !before.has(name)))
    .toEqual([]);
});
