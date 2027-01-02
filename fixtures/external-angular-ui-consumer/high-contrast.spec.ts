import { expect, type Locator, type Page, test } from '@playwright/test';
import { join } from 'node:path';

const origin = 'http://ui-consumer.test';
const browserFiles = join(__dirname, 'dist/browser');
const pageErrors: string[] = [];

test.beforeEach(async ({ page }) => {
  pageErrors.length = 0;
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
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
  page.getByRole('region', { name: 'High contrast' });
const box = (page: Page, name: string) =>
  region(page).locator(`[data-hc="${name}"]`);
const change = (page: Page) =>
  region(page).getByRole('button', { name: 'HC change' });

/** How many pixels of two pictures are clearly different. */
async function difference(
  page: Page,
  before: Buffer,
  after: Buffer,
): Promise<number> {
  return page.evaluate(
    async (images) => {
      const [first, second] = await Promise.all(
        images.map(async (data) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          const canvas = document.createElement('canvas');
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext('2d')!;
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      let count = 0;
      for (let index = 0; index < first.length; index += 4) {
        const change = [0, 1, 2].map((channel) =>
          Math.abs(first[index + channel] - (second[index + channel] ?? 0)),
        );
        count += Math.max(...change) > 90 ? 1 : 0;
      }
      return count;
    },
    [before.toString('base64'), after.toString('base64')],
  );
}

const picture = (target: Locator) =>
  target.screenshot({ animations: 'disabled' });

/** Components with a state, and the part that has no text that changes. */
const states: Record<string, string> = {
  avatar: '',
  status: '',
  progress: '',
  segments: '',
  ring: '',
  stat: '',
  password: '.n-password__bar >> nth=2',
  stepper: '',
  treetable: '',
  button: '',
  tonal: '',
  toggle: '',
  chip: '',
  segmented: '',
  tabs: '',
  pills: '',
  switch: '',
  checkbox: '',
  radio: '',
  listbox: '',
  slider: '',
  knob: '',
  rating: '',
  color: '.cp-sw >> nth=0',
  calendar: '',
  pages: '',
  sidebar: '',
  bottomnav: '',
  navbar: '',
  order: '',
};

for (const [name, part] of Object.entries(states)) {
  test(`${name}: its state is visible with high contrast`, async ({ page }) => {
    // The number inside the dial changes, and the test is about the dial.
    await page.addStyleTag({
      content:
        'n-knob text, .n-rating__value { visibility: hidden !important; }',
    });
    const target = part ? box(page, name).locator(part) : box(page, name);
    // Take in the outline of the part, which is outside of it.
    const before = await picture(target);
    await change(page).click();
    await expect
      .poll(async () => difference(page, before, await picture(target)))
      .toBeGreaterThan(20);
  });
}

const interactive = [
  ...['password', 'button', 'tonal', 'toggle', 'chip', 'segmented', 'tabs'],
  ...['pills', 'switch', 'checkbox', 'radio', 'listbox', 'slider', 'knob'],
  ...['rating', 'color', 'calendar', 'pages', 'sidebar', 'bottomnav', 'order'],
  ...['view', 'number', 'speeddial', 'treetable'],
];

for (const on of [false, true]) {
  for (const name of interactive) {
    test(`${name}: the focus is visible with high contrast${on ? ', also when selected' : ''}`, async ({
      page,
    }) => {
      if (on) {
        await change(page).click();
      }
      const target = box(page, name);
      const plain = await picture(target);
      // Start with the keyboard from the element before this component.
      await target.evaluate((element) => {
        const start = document.createElement('button');
        start.id = 'hc-start';
        element.before(start);
        start.focus();
      });
      for (let step = 0; step < 8; step++) {
        await page.keyboard.press('Tab');
        const focused = target.locator(':focus');
        if (!(await focused.count())) {
          expect(step, 'something takes the focus').toBeGreaterThan(0);
          return;
        }
        const label = await focused.evaluate((element) => element.outerHTML);
        expect(
          await difference(page, plain, await picture(target)),
          label.slice(0, 160),
        ).toBeGreaterThan(40);
      }
    });
  }
}

test('fields with an error have a second line', async ({ page }) => {
  await page
    .getByRole('region', { name: 'Signal forms' })
    .getByRole('button', { name: 'S save' })
    .click();
  const fields = page
    .getByRole('region', { name: 'Signal forms' })
    .locator('[aria-invalid="true"]:visible:not(:focus-visible)');
  expect(await fields.count()).toBeGreaterThan(15);
  for (const field of await fields.all()) {
    await expect(field).toHaveCSS('outline-style', 'solid');
  }
});

test('the open list shows the chosen option and the active one', async ({
  page,
}) => {
  const form = page.getByRole('region', { name: 'Signal forms' });
  await form.getByRole('button', { name: 'S fill' }).click();
  await form.locator('[data-field="select"] [role="combobox"]').click();
  // An open panel hides what is behind it.
  await expect(
    page.locator('.cdk-overlay-container .n-select-field__panel'),
  ).toHaveCSS('background-color', /^rgb\(/);
  const options = page.locator('.cdk-overlay-container [role="option"]');
  const colors = await options.evaluateAll((items) =>
    items.map((item) => getComputedStyle(item).backgroundColor),
  );
  expect(new Set(colors).size).toBeGreaterThan(1);
  await page.keyboard.press('ArrowDown');
  await expect(
    page.locator('.cdk-overlay-container .n-select-field__option--active'),
  ).toHaveCSS('outline-style', 'solid');
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`the text of the dial has the ${colorScheme} system color`, async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: 'active', colorScheme });
    const system = await page.evaluate(() => {
      const probe = document.createElement('i');
      probe.style.color = 'CanvasText';
      document.body.append(probe);
      return getComputedStyle(probe).color;
    });
    await expect(box(page, 'knob').locator('text')).toHaveCSS('fill', system);
  });
}
