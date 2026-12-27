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
  page.getByRole('region', { name: 'Panel behavior' });

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error('The element has no box');
  return found;
}

test('moves through NTabs with the arrow keys', async ({ page }) => {
  const tabs = region(page).getByRole('tablist', { name: 'Account' });
  const tab = (name: string) => tabs.getByRole('tab', { name });
  await expect(tab('Usage')).toHaveAttribute('tabindex', '0');
  await expect(tab('Profile')).toHaveAttribute('tabindex', '-1');

  // It skips the disabled tab and goes around at the end.
  await tab('Usage').press('ArrowRight');
  await expect(tab('Team')).toBeFocused();
  await expect(region(page).getByText('Team members')).toBeVisible();
  await tab('Team').press('ArrowRight');
  await expect(tab('Profile')).toBeFocused();
  await tab('Profile').press('ArrowLeft');
  await expect(tab('Team')).toBeFocused();
  await tab('Team').press('Home');
  await expect(tab('Profile')).toHaveAttribute('aria-selected', 'true');
  await tab('Profile').press('End');
  await expect(tab('Team')).toHaveAttribute('tabindex', '0');
});

test('draws NTabs whose tabs and panels come from @for and @if', async ({
  page,
}) => {
  for (const [name, text] of [
    ['Cities', 'Weather in Lima'],
    ['Cities first', 'News of Lima'],
  ] as const) {
    const tabs = region(page).getByRole('tablist', { name, exact: true });
    await expect(tabs.getByRole('tab')).toHaveText(['Quito', 'Lima', 'Bogota']);
    const lima = tabs.getByRole('tab', { name: 'Lima' });
    await expect(lima).toHaveAttribute('tabindex', '0');
    const panel = region(page).getByText(text);
    await expect(panel).toHaveRole('tabpanel');
    await expect(panel).toHaveAccessibleName('Lima');
    await expect(lima).toHaveAttribute(
      'aria-controls',
      (await panel.getAttribute('id')) ?? '',
    );
  }
});

test('connects each NTabPanel with its tab', async ({ page }) => {
  const outer = region(page).getByRole('tabpanel', { name: 'Usage' });
  await expect(outer).toBeVisible();
  const inner = outer.getByRole('tabpanel', { name: 'Day' });
  await expect(inner).toHaveText('Usage of the day');

  const day = outer.getByRole('tab', { name: 'Day' });
  await expect(day).toHaveAttribute(
    'aria-controls',
    (await inner.getAttribute('id')) ?? '',
  );
  await day.press('ArrowRight');
  await expect(outer.getByRole('tabpanel', { name: 'Week' })).toBeVisible();
  await expect(
    region(page)
      .getByRole('tablist', { name: 'Account' })
      .getByRole('tab', { name: 'Usage' }),
  ).toHaveAttribute('aria-selected', 'true');
});

test('keeps an accordion inside another one apart', async ({ page }) => {
  const header = (name: string) =>
    region(page).getByRole('button', { name, includeHidden: true });
  await header('Inner two').click();
  await expect(header('Outer one')).toHaveAttribute('aria-expanded', 'true');
  await expect(header('Inner one')).toHaveAttribute('aria-expanded', 'false');

  await header('Outer two').click();
  await expect(header('Outer one')).toHaveAttribute('aria-expanded', 'false');
  await expect(header('Inner two')).toHaveAttribute('aria-expanded', 'true');
});

test('draws a line between the sections of NAccordion', async ({ page }) => {
  const width = (name: string) =>
    region(page)
      .locator('.n-accordion-tab')
      .filter({ has: page.getByText(name, { exact: true }) })
      .last()
      .evaluate((tab) => getComputedStyle(tab).borderBottomWidth);
  expect(await width('Inner one')).toBe('1px');
  expect(await width('Inner two')).toBe('0px');
});

test('names the button of NPanel after its title', async ({ page }) => {
  await expect(
    region(page).getByRole('heading', { name: 'Storage', level: 2 }),
  ).toBeVisible();
  await region(page)
    .getByRole('button', { name: 'Collapse panel Storage' })
    .click();
  await expect(
    region(page).getByRole('button', { name: 'Expand panel Storage' }),
  ).toHaveAttribute('aria-expanded', 'false');
});

test('keeps NFieldset inside a narrow parent', async ({ page }) => {
  const fieldset = region(page).getByRole('group', { name: 'Region' });
  expect((await box(fieldset)).width).toBeLessThanOrEqual(200);

  // The field has room for its focus ring before the content is cut.
  const field = await box(region(page).getByLabel('Region name'));
  const clip = await box(fieldset.locator('.n-fieldset__inner'));
  expect(field.x - clip.x).toBeGreaterThanOrEqual(4);
});

test('reads the text of NDivider', async ({ page }) => {
  const divider = region(page).locator('n-divider');
  await expect(divider.getByRole('separator')).toHaveCount(1);
  await expect(divider).toMatchAriaSnapshot(`
    - separator
    - text: or continue with
  `);
});

test('makes NScrollArea focusable only when it scrolls', async ({ page }) => {
  const area = (name: string) => region(page).getByRole('region', { name });
  await expect(area('Short list')).toHaveCount(0);
  await expect(area('Growing list')).toHaveCount(0);
  await region(page).getByRole('button', { name: 'Add lines' }).click();
  await expect(area('Growing list')).toHaveAttribute('tabindex', '0');
});

test('draws the wide scrollbar of NScrollArea', async ({ page }) => {
  const styles = await region(page)
    .locator('.n-scroll-area--md')
    .evaluate((area) => ({
      own: getComputedStyle(area).scrollbarWidth,
      bar: getComputedStyle(area, '::-webkit-scrollbar').width,
    }));
  expect(styles).toEqual({ own: 'auto', bar: '10px' });
});

test('describes and draws the handles of nested splitters', async ({
  page,
}) => {
  const outer = region(page).getByRole('separator', { name: 'Outer panes' });
  const inner = region(page).getByRole('separator', { name: 'Inner panes' });
  await expect(outer).toHaveAttribute('aria-orientation', 'horizontal');
  await expect(inner).toHaveAttribute('aria-orientation', 'vertical');
  const handle = await box(inner.locator('.n-splitter__handle'));
  expect(handle.height).toBeGreaterThan(handle.width);
});

test('starts to resize only with the main button', async ({ page }) => {
  const outer = region(page).getByRole('separator', { name: 'Outer panes' });
  await outer.scrollIntoViewIfNeeded();
  const { x, y, width } = await box(outer);
  await page.mouse.move(x + width / 2, y + 3);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(x + width / 2, y + 40);
  await page.mouse.up({ button: 'right' });
  await expect(outer).toHaveAttribute('aria-valuenow', '50');

  await page.mouse.move(x + width / 2, y + 3);
  await page.mouse.down();
  await page.mouse.move(x + width / 2, y + 40);
  await page.mouse.up();
  await expect(outer).not.toHaveAttribute('aria-valuenow', '50');
});

test('lets the user select the text of NSplitView', async ({ page }) => {
  await region(page).getByText('Selectable words').dblclick();
  expect(await page.evaluate(() => getSelection()?.toString().trim())).toMatch(
    /^(Selectable|words)$/,
  );
});

test('keeps a sticky NToolbar in view, in one row', async ({ page }) => {
  const scroller = region(page).getByTestId('scroller');
  await scroller.scrollIntoViewIfNeeded();
  const toolbar = scroller.getByRole('toolbar', { name: 'Document tools' });
  const undo = await box(toolbar.getByRole('button', { name: 'Undo' }));
  const redo = await box(toolbar.getByRole('button', { name: 'Redo' }));
  expect(redo.y).toBe(undo.y);

  await scroller.evaluate((element) => element.scrollTo(0, 300));
  await expect(toolbar).toBeInViewport({ ratio: 1 });
});

test('fits the names of NStepper in a narrow place', async ({ page }) => {
  const stepper = await box(region(page).getByTestId('narrow stepper'));
  const labels = await region(page)
    .getByTestId('narrow stepper')
    .locator('.n-stepper__label')
    .all();
  const boxes = await Promise.all(labels.map(box));
  boxes.forEach((label, index) => {
    const next = boxes[index + 1]?.x ?? stepper.x + stepper.width;
    expect(label.x + label.width).toBeLessThanOrEqual(next + 0.5);
  });
});

test('draws the border of an outline NButton', async ({ page }) => {
  const border = await region(page)
    .getByRole('button', { name: 'Bordered' })
    .evaluate((button) => getComputedStyle(button, '::before').backgroundImage);
  expect(border).toContain('linear-gradient');
});

test('animates the thumb of NSwitch', async ({ page }) => {
  const property = await region(page)
    .locator('n-switch')
    .evaluate((host) =>
      [...host.querySelectorAll('*')].some((element) =>
        getComputedStyle(element).transitionProperty.includes('transform'),
      ),
    );
  expect(property).toBe(true);
});
