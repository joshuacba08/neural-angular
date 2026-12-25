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
  page.getByRole('region', { name: 'Media behavior' });

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error('The element has no box');
  return found;
}

/** Drops files with the mouse, which has no limit on how many. */
async function drop(zone: Locator, names: string[]) {
  await zone.evaluate((element, fileNames) => {
    const dataTransfer = new DataTransfer();
    for (const name of fileNames) {
      dataTransfer.items.add(new File(['x'], name));
    }
    element.dispatchEvent(
      new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }),
    );
  }, names);
}

test('leaves the arrow keys to the fields inside NCarousel', async ({
  page,
}) => {
  const deck = region(page).getByRole('region', { name: 'Forms deck' });
  const note = deck.getByRole('textbox', { name: 'Note 1' });
  await note.press('End');
  await note.press('ArrowLeft');
  await expect(
    deck.getByRole('button', { name: 'Go to page 1' }),
  ).toHaveAttribute('aria-current', 'true');
  // The slides out of view are not in the way of the Tab key.
  await page.keyboard.press('Tab');
  await expect(deck.getByRole('button', { name: 'Next slide' })).toBeFocused();
  await expect(deck.locator('input:not([inert] input)')).toHaveCount(1);
});

test('keeps the focus on the buttons of NCarousel at the last slide', async ({
  page,
}) => {
  const deck = region(page).getByRole('region', { name: 'Forms deck' });
  const next = deck.getByRole('button', { name: 'Next slide' });
  await next.press('Enter');
  await next.press('Enter');
  await expect(next).toBeDisabled();
  await expect(next).toBeFocused();
});

test('stops and plays the slides of NCarousel', async ({ page }) => {
  const deck = region(page).getByRole('region', { name: 'Playing deck' });
  const turns = region(page).getByRole('status', { name: 'Deck turns' });
  await expect.poll(async () => Number(await turns.textContent())).toBeGreaterThan(1);
  await deck.getByRole('button', { name: 'Pause the slides' }).click();
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  const stopped = await turns.textContent();
  await page.waitForTimeout(700);
  await expect(turns).toHaveText(stopped!);
  await deck.getByRole('button', { name: 'Play the slides' }).click();
  await page.mouse.move(0, 0);
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expect(turns).not.toHaveText(stopped!);
});

test('shows one whole slide of a vertical NCarousel', async ({ page }) => {
  const deck = region(page).getByRole('region', { name: 'Tall deck' });
  await deck.getByRole('button', { name: 'Next slide' }).click();
  const view = await box(deck.locator('.n-carousel__viewport'));
  await expect
    .poll(async () => {
      const slide = await box(deck.locator('.n-carousel__slide').nth(1));
      return [Math.round(slide.y - view.y), Math.round(slide.height - view.height)];
    })
    .toEqual([0, 0]);
});

test('swipes the images of NGallery with a mouse', async ({ page }) => {
  const gallery = region(page).getByRole('group', { name: 'Colors' });
  const stage = gallery.locator('.n-gallery__stage');
  await stage.scrollIntoViewIfNeeded();
  const area = await box(stage);
  await page.mouse.move(area.x + area.width * 0.7, area.y + area.height / 2);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width * 0.2, area.y + area.height / 2, {
    steps: 4,
  });
  await page.mouse.up();
  await expect(
    region(page).getByRole('status', { name: 'Color shown' }),
  ).toHaveText('1');
});

test('keeps the shape of NGallery and shows the current thumbnail', async ({
  page,
}) => {
  const gallery = region(page).getByRole('group', { name: 'Colors' });
  await gallery.focus();
  for (let image = 0; image < 5; image++) {
    await page.keyboard.press('ArrowRight');
  }
  const stage = await box(gallery.locator('.n-gallery__stage'));
  expect(stage.width / stage.height).toBeCloseTo(16 / 9, 1);
  const thumbs = gallery.getByRole('group', { name: 'Gallery thumbnails' });
  await expect(thumbs.getByRole('button', { name: 'View teal' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  const list = await box(thumbs);
  const last = await box(thumbs.getByRole('button', { name: 'View teal' }));
  expect(last.y + last.height).toBeLessThanOrEqual(list.y + list.height + 1);
  expect(list.height).toBeLessThanOrEqual(stage.height + 1);
});

test('moves through the full view of NGallery', async ({ page }) => {
  const gallery = region(page).getByRole('group', { name: 'Colors' });
  await gallery.getByRole('button', { name: 'Open fullscreen preview' }).click();
  await expect(page.getByRole('dialog', { name: 'red' })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog', { name: 'blue' })).toBeVisible();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Next image' })
    .click();
  await expect(page.getByRole('dialog', { name: 'green' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('moves a zoomed image of NGallery with the pointer', async ({ page }) => {
  const gallery = region(page).getByRole('group', { name: 'Colors' });
  await gallery.getByRole('button', { name: 'Toggle zoom 1×' }).click();
  await gallery.locator('.n-gallery__stage').hover({ position: { x: 20, y: 90 } });
  const origin = () =>
    gallery
      .locator('.n-gallery__main-img')
      .evaluate((image) => parseFloat((image as HTMLElement).style.transformOrigin));
  expect(await origin()).toBeLessThan(50);
});

test('announces the images and the whole percentage of NImageCompare', async ({
  page,
}) => {
  const slider = region(page).getByRole('slider', { name: 'Color change' });
  const figure = region(page).locator('n-image-compare');
  await expect(figure.getByRole('img', { name: 'Red square' })).toBeAttached();
  await slider.scrollIntoViewIfNeeded();
  const area = await box(slider);
  await page.mouse.click(area.x + area.width / 3, area.y + 40);
  await expect(slider).toHaveAttribute('aria-valuenow', '33');
  await expect(figure.locator('.n-ic-pct')).toHaveText('33%');
  await figure.getByRole('button', { name: '100%' }).click();
  await expect(slider).toHaveAttribute('aria-valuenow', '100');
});

test('shows the file when NMediaPreview cannot load its image', async ({
  page,
}) => {
  const preview = region(page).locator('n-media-preview');
  await expect(preview.getByText('Lost photo')).toHaveCount(1);
  await expect(preview).toContainText('Preview');
  await expect(preview.locator('img')).toHaveCount(0);
});

test('accepts one dropped file when NDropzone is not multiple', async ({
  page,
}) => {
  const zone = region(page).getByRole('group', { name: 'Drop one file' });
  const dropped = region(page).getByRole('status', { name: 'Dropped files' });
  await drop(zone, ['a.txt', 'b.txt']);
  await expect(dropped).toBeEmpty();
  await drop(zone, ['a.txt']);
  await expect(dropped).toHaveText('a.txt');
});

test('keeps the drag state of NDropzone over its content', async ({ page }) => {
  const zone = region(page).getByRole('group', { name: 'Drop one file' });
  await zone.dispatchEvent('dragenter');
  await expect(zone).toHaveClass(/n-dropzone--dragging/);
  await zone.evaluate((element) =>
    element.dispatchEvent(
      new DragEvent('dragleave', { relatedTarget: element.firstElementChild }),
    ),
  );
  await expect(zone).toHaveClass(/n-dropzone--dragging/);
  await zone.dispatchEvent('dragleave');
  await expect(zone).not.toHaveClass(/n-dropzone--dragging/);
});

test('explains the rejected files of a basic NFileUpload', async ({ page }) => {
  const upload = region(page).getByRole('group', { name: 'Contract' });
  await upload.locator('input[type=file]').setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('x'),
  });
  await expect(upload.getByRole('alert')).toContainText('notes.txt');
});

test('keeps the focus in NFileUpload when files are removed', async ({
  page,
}) => {
  const upload = region(page).getByRole('group', { name: 'Photos' });
  await upload.locator('input[type=file]').setInputFiles(
    ['one.txt', 'two.txt'].map((name) => ({
      name,
      mimeType: 'text/plain',
      buffer: Buffer.from(name),
    })),
  );
  await region(page).getByRole('button', { name: 'Fail the first photo' }).click();
  await expect(upload.getByText('The server is full')).toBeVisible();
  await expect(
    upload.getByRole('button', { name: 'Retry upload: one.txt' }),
  ).toBeVisible();
  await upload.getByRole('button', { name: 'Remove one.txt' }).press('Enter');
  const second = upload.getByRole('button', { name: 'Remove two.txt' });
  await expect(second).toBeFocused();
  await second.press('Enter');
  await expect(upload.getByRole('listitem')).toHaveCount(0);
  await expect(upload.locator('button').first()).toBeFocused();
});
