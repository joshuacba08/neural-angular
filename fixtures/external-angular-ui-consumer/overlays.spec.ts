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

const button = (page: Page, name: string) =>
  page
    .getByRole('region', { name: 'Overlay behavior' })
    .getByRole('button', { name, exact: true });
const log = (page: Page) => page.getByLabel('Overlay log');

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error('The element has no box');
  return found;
}

for (const [name, open, title] of [
  ['NDialog', 'Open notice', 'Notice'],
  ['NDrawer', 'Open notes', 'Notes'],
]) {
  test(`focuses ${name} itself when it has nothing to focus`, async ({
    page,
  }) => {
    await button(page, open).press('Enter');
    const panel = page.getByRole('dialog', { name: title });
    await expect(panel).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await expect(button(page, open)).toBeFocused();
  });
}

test('lets the keyboard leave an NDialog that is not modal', async ({
  page,
}) => {
  await button(page, 'Open palette').click();
  const palette = page.getByRole('dialog', { name: 'Palette' });
  const pick = palette.getByRole('button', { name: 'Pick color' });
  await pick.focus();
  await page.keyboard.press('Tab');
  await expect(palette.locator(':focus')).toHaveCount(0);
});

test('keeps the text of NConfirmDialog while it closes', async ({ page }) => {
  await button(page, 'Ask').click();
  const confirm = page.getByRole('alertdialog', { name: 'Delete it?' });
  await expect(confirm).toBeVisible();
  const seen = await page.evaluate(async () => {
    const title = document.querySelector('.n-confirm-dialog__title');
    const titles = new Set<string>();
    document.querySelector<HTMLElement>('.n-confirm-dialog__close')?.click();
    while (title?.isConnected) {
      titles.add(title.textContent?.trim() ?? '');
      await new Promise(requestAnimationFrame);
    }
    return [...titles];
  });
  expect(seen).toEqual(['Delete it?']);
  await expect(log(page)).toHaveText('hidden | kept by dismiss');
});

test('answers an NConfirmDialog request only once', async ({ page }) => {
  await button(page, 'Ask').click();
  const accept = page.getByRole('button', { name: 'Delete', exact: true });
  await expect(accept).toBeVisible();
  await accept.evaluate((element: HTMLElement) => {
    element.click();
    element.click();
  });
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(log(page)).toHaveText('hidden | deleted | accepted');

  // Closing when nothing is open is not an event.
  await button(page, 'Close all').click();
  await expect(log(page)).toHaveText('hidden | deleted | accepted');
});

test('focuses the safe answer of NConfirmDialog, or the chosen one', async ({
  page,
}) => {
  await button(page, 'Ask').press('Enter');
  await expect(
    page.getByRole('button', { name: 'Keep', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(button(page, 'Ask')).toBeFocused();

  await button(page, 'Ask and suggest').press('Enter');
  await expect(
    page.getByRole('button', { name: 'Continue', exact: true }),
  ).toBeFocused();
});

test('dismisses an NConfirmDialog request that another one replaces', async ({
  page,
}) => {
  await button(page, 'Ask twice').click();
  await expect(page.getByRole('alertdialog', { name: 'Second' })).toBeVisible();
  await expect(log(page)).toHaveText('hidden | first dismiss');
});

test('separates an NConfirmDialog of the page from the requests', async ({
  page,
}) => {
  await button(page, 'Ask from the service').click();
  const asked = page.getByRole('alertdialog', { name: 'Service question' });
  await expect(asked).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(asked).toHaveCount(0);

  await button(page, 'Ask from the page').click();
  const own = page.getByRole('alertdialog', { name: 'Page question' });
  await own.getByRole('button', { name: 'Later' }).click();
  await expect(own).toHaveCount(0);
  await expect(log(page)).toHaveText('own hidden | own hidden');
});

test('names an NDialog without a title and keeps its size while it closes', async ({
  page,
}) => {
  await button(page, 'Open viewer').click();
  const viewer = page.getByRole('dialog', { name: 'Photo viewer' });
  await viewer.getByRole('button', { name: 'Maximize dialog' }).click();
  await expect(viewer).toHaveClass(/n-dialog--fullscreen/);
  const kept = await viewer.evaluate(async (panel) => {
    panel.querySelector<HTMLElement>('.n-dialog__close')?.click();
    let full = true;
    while (panel.isConnected) {
      full &&= panel.classList.contains('n-dialog--fullscreen');
      await new Promise(requestAnimationFrame);
    }
    return full;
  });
  expect(kept).toBe(true);
});

test('stacks the toasts in the center around the middle', async ({ page }) => {
  await button(page, 'Notify in center').click();
  const toasts = page.getByRole('status').filter({ hasText: 'Center' });
  await expect(toasts).toHaveCount(2);
  await expect(async () => {
    const [first, second] = await Promise.all((await toasts.all()).map(box));
    const gap = second.y - (first.y + first.height);
    expect(gap).toBeGreaterThan(8);
    expect(gap).toBeLessThan(16);
    const middle = (first.y + second.y + second.height) / 2;
    const { height } = page.viewportSize() ?? { height: 0 };
    expect(Math.abs(middle - height / 2)).toBeLessThan(2);
  }).toPass({ timeout: 4000 });
});

test('keeps the buttons of a long NConfirmDialog on the screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 480 });
  await button(page, 'Ask with details').click();
  await expect(
    page.getByRole('button', { name: 'Agree', exact: true }),
  ).toBeInViewport({ ratio: 1 });
});

test('names NConfirmPopup by its title', async ({ page }) => {
  await button(page, 'Ask here').click();
  const popup = page.getByRole('alertdialog', { name: 'Archive it?' });
  await expect(popup).toHaveAccessibleDescription('You can restore it later.');
});

test('keeps the text of NPopover clear of its close button', async ({
  page,
}) => {
  const trigger = button(page, 'Show info');
  await trigger.click();
  const text = await box(page.getByTestId('info-text'));
  const close = await box(page.getByRole('button', { name: 'Close popover' }));
  expect(text.x + text.width).toBeLessThanOrEqual(close.x);
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('scrolls an NPopover that is taller than the screen', async ({ page }) => {
  await button(page, 'Show terms').click();
  const accept = page.getByRole('button', { name: 'Accept terms' });
  await accept.scrollIntoViewIfNeeded();
  await expect(accept).toBeInViewport({ ratio: 1 });
});

test('keeps a hover popover open for the pointer and opens it with the keyboard', async ({
  page,
}) => {
  const author = button(page, 'Author');
  const card = page.getByText('Joined in 2024');
  await author.hover();
  await expect(card).toBeVisible();
  const target = await box(card);
  await page.mouse.move(target.x + 5, target.y + 5, { steps: 8 });
  await page.waitForTimeout(400);
  await expect(card).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(card).toHaveCount(0);

  await author.focus();
  await expect(card).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
});

test('wraps a long NTooltip inside its bubble', async ({ page }) => {
  await button(page, 'Long hint').hover();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toBeVisible();
  expect(
    await tooltip.evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    ),
  ).toBeLessThanOrEqual(1);
});

test('updates an open NTooltip and keeps it open under the pointer', async ({
  page,
}) => {
  const copy = button(page, 'Copy');
  const tooltip = page.getByRole('tooltip');
  await copy.hover();
  await expect(tooltip).toHaveText('Copy the link');
  await copy.click();
  await expect(tooltip).toHaveText('Copied');

  const target = await box(tooltip);
  await page.mouse.move(
    target.x + target.width / 2,
    target.y + target.height / 2,
    { steps: 5 },
  );
  await page.waitForTimeout(400);
  await expect(tooltip).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(tooltip).toHaveCount(0);
});

test('hides NTooltip after a quick hover, focus and leave', async ({
  page,
}) => {
  await button(page, 'Copy').evaluate((element: HTMLElement) => {
    element.dispatchEvent(new MouseEvent('mouseenter'));
    element.focus();
    element.dispatchEvent(new MouseEvent('mouseleave'));
  });
  await page.waitForTimeout(400);
  await expect(page.getByRole('tooltip')).toHaveCount(0);
});

test('points the arrow of NTooltip at its trigger when it flips', async ({
  page,
}) => {
  const trigger = button(page, 'Edge hint');
  await trigger.hover();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toHaveClass(/n-tooltip--bottom/);
  const anchor = await box(trigger);
  expect((await box(tooltip)).y).toBeGreaterThanOrEqual(
    anchor.y + anchor.height,
  );
});

test('stacks the toasts of NToastService by their height', async ({ page }) => {
  await button(page, 'Notify three times').click();
  const toasts = page.getByRole('status').filter({ hasText: 'toast' });
  await expect(toasts).toHaveCount(3);

  const expectApart = async () => {
    const boxes = await Promise.all((await toasts.all()).map(box));
    boxes.sort((a, b) => a.y - b.y);
    for (let i = 1; i < boxes.length; i++) {
      const gap = boxes[i].y - (boxes[i - 1].y + boxes[i - 1].height);
      expect(gap).toBeGreaterThan(4);
      expect(gap).toBeLessThan(24);
    }
    expect(boxes[0].y).toBeLessThan(24);
  };
  await expect(expectApart).toPass({ timeout: 4000 });

  // The others move up to fill the space.
  await toasts.filter({ hasText: 'First toast' }).getByRole('button').click();
  await expect(toasts).toHaveCount(2);
  await expect(expectApart).toPass({ timeout: 4000 });
});

test('waits to close a toast while the pointer is on it', async ({ page }) => {
  await button(page, 'Notify briefly').click();
  const toast = page.getByRole('status').filter({ hasText: 'Short' });
  await toast.hover();
  await page.waitForTimeout(1200);
  await expect(toast).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(toast).toHaveCount(0);
});

test('shows the initial messages of NToast once', async ({ page }) => {
  await button(page, 'Show greeting').click();
  const greeting = page.getByText('Welcome back');
  await expect(greeting).toBeVisible();
  await expect(greeting).toHaveCount(0);
  await page.waitForTimeout(500);
  await expect(greeting).toHaveCount(0);
});
