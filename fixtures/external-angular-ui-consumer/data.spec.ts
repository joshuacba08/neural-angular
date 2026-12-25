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
  page.getByRole('region', { name: 'Data behavior' });
const table = (page: Page, name: string) =>
  region(page)
    .locator('n-table')
    .filter({ has: page.getByRole('table', { name }) });

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error('The element has no box');
  return found;
}

test('filters NTable by the text on screen and without accents', async ({
  page,
}) => {
  const cities = table(page, 'Cities');
  const search = cities.getByRole('textbox', { name: 'Filter table rows' });
  const rows = cities.locator('tbody tr');
  await search.fill('malaga');
  await expect(rows).toHaveCount(2);
  await search.fill('345 thousand');
  await expect(rows).toHaveText(/Bilbao/);
  await search.fill('nothing like this');
  await expect(cities.getByRole('cell')).toHaveText('No matching rows');
  await expect(cities).toContainText('0–0');
});

test('selects only the filtered rows of NTable and keeps the others', async ({
  page,
}) => {
  const cities = table(page, 'Cities');
  const chosen = region(page).getByRole('status', { name: 'Chosen cities' });
  const all = cities.getByRole('checkbox', { name: 'Select all rows' });
  await cities.getByRole('checkbox', { name: 'Select row 2' }).check();
  await expect(all).toBeChecked({ indeterminate: true });
  await cities.getByRole('textbox').fill('malaga');
  await all.check();
  await expect(chosen).toHaveText('Bilbao, Málaga, Málaga Este');
  await all.uncheck();
  await expect(chosen).toHaveText('Bilbao');
});

test('does not select a row of NTable when a button inside it is used', async ({
  page,
}) => {
  const cities = table(page, 'Cities');
  await cities.getByRole('button', { name: 'Open Bilbao' }).click();
  await expect(
    region(page).getByRole('status', { name: 'Opened city' }),
  ).toHaveText('Bilbao');
  await expect(
    region(page).getByRole('status', { name: 'Chosen cities' }),
  ).toBeEmpty();
});

test('shows the last page of NTable when its rows get fewer', async ({
  page,
}) => {
  const cities = table(page, 'Cities');
  const pages = cities.getByRole('group', { name: 'Pagination' });
  await pages.getByRole('button', { name: 'Page 3' }).click();
  await expect(pages.getByRole('button', { name: 'Page 3' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(cities.locator('tbody tr')).toHaveText(/Lugo/);
  await region(page).getByRole('button', { name: 'Keep two cities' }).click();
  await expect(cities.locator('tbody tr')).toHaveCount(2);
});

test('keeps the focus on the page buttons of NTable at the last page', async ({
  page,
}) => {
  const next = table(page, 'Cities').getByRole('button', { name: 'Next page' });
  await next.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await expect(next).toBeFocused();
});

test('shows the pages of NTable that a server sends', async ({ page }) => {
  const server = table(page, 'Server rows');
  await expect(server.locator('tbody tr')).toHaveText([/Row 1/, /Row 2/]);
  await server.getByRole('button', { name: 'Page 3' }).click();
  await expect(server.locator('tbody tr')).toHaveText([/Row 5/, /Row 6/]);
});

test('selects the rows of NTable that have no id one by one', async ({
  page,
}) => {
  const rows = table(page, 'Rows without id');
  await rows.getByRole('checkbox', { name: 'Select row North' }).check();
  await expect(
    rows.getByRole('checkbox', { name: 'Select row South' }),
  ).not.toBeChecked();
});

test('shows every child of a long NTree branch', async ({ page }) => {
  const tree = region(page).getByRole('tree', { name: 'Long tree' });
  const last = tree.getByRole('treeitem', { name: 'Informe año 40' });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  const treeBox = await box(tree);
  const lastBox = await box(last);
  expect(lastBox.y + lastBox.height).toBeLessThanOrEqual(
    treeBox.y + treeBox.height + 1,
  );
});

test('shows that the rows of NTable are loading', async ({ page }) => {
  const slow = region(page).getByRole('table', { name: 'Slow rows' });
  await expect(slow).toHaveAttribute('aria-busy', 'true');
  await expect(slow.locator('n-skeleton').first()).toBeVisible();
  await expect(slow.getByText('No matching rows')).toHaveCount(0);
  await region(page).getByRole('button', { name: 'Receive rows' }).click();
  await expect(slow.getByRole('cell', { name: 'North' })).toBeVisible();
  await expect(slow.locator('n-skeleton')).toHaveCount(0);
  const bar = region(page).getByRole('progressbar', { name: 'Loading' });
  await expect(bar).toBeVisible();
  await region(page).getByRole('button', { name: 'Stop loading' }).click();
  await expect(bar).toHaveCount(0);
  await expect(slow).not.toHaveAttribute('aria-busy');
});

test('says how many rows of NTable are selected', async ({ page }) => {
  const cities = region(page).locator('n-table').first();
  await cities.getByRole('checkbox', { name: 'Select all rows' }).check();
  await expect(cities.getByRole('status')).toContainText('selected');
});

test('shows the selected node of NTree, also in a filter', async ({
  page,
}) => {
  const tree = region(page).locator('n-tree').first();
  const node = tree.getByRole('treeitem', { name: 'Informe año 7', exact: true });
  await node.click();
  await expect(node).toHaveAttribute('aria-selected', 'true');
  await expect(tree.locator('[aria-selected=true]')).toHaveCount(1);
  await tree.getByRole('textbox').fill('AÑO 7');
  await expect(tree.locator('mark')).toHaveText(['año 7']);
  await expect(node).toHaveAttribute('aria-selected', 'true');
  await expect(
    region(page).getByRole('status', { name: 'Chosen node' }),
  ).toHaveText('Informe año 7');
});

test('says when no node of NTree matches', async ({ page }) => {
  const tree = region(page).locator('n-tree').first();
  const search = tree.getByRole('textbox');
  await search.fill('ano 7');
  await expect(tree.getByRole('treeitem')).toHaveCount(2);
  await search.fill('nothing like this');
  await expect(tree.getByRole('status')).toHaveText('No matching nodes');
});

test('closes a branch of NTreeTable while it is filtered', async ({ page }) => {
  const regions = region(page).locator('n-tree-table');
  const row = (name: string) => regions.getByRole('row', { name });
  await regions.getByRole('textbox').fill('lugo');
  await expect(row('Lugo')).toBeVisible();
  await regions.getByRole('button', { name: 'Collapse Galicia' }).click();
  await expect(row('Lugo')).toHaveCount(0);
  await regions.getByRole('button', { name: 'Expand Galicia' }).click();
  await expect(row('Lugo')).toBeVisible();
});

test('keeps the children of a row that NTreeTable finds', async ({ page }) => {
  const regions = region(page).locator('n-tree-table');
  await regions.getByRole('textbox').fill('galicia');
  await regions.getByRole('button', { name: 'Expand Galicia' }).click();
  await expect(regions.getByRole('row', { name: 'Vigo' })).toBeVisible();
  await regions.getByRole('checkbox', { name: 'Select Vigo' }).check();
  await expect(
    regions.getByRole('checkbox', { name: 'Select all visible rows' }),
  ).toBeChecked({ indeterminate: true });
});

test('sorts, filters and pages NDataView as people read', async ({ page }) => {
  const view = region(page).locator('n-data-view');
  const files = view.locator('.file');
  await expect(files).toHaveText(['Página 1']);
  await region(page).getByRole('button', { name: 'Keep two files' }).click();
  await expect(files).toHaveText(['Página 10', 'Página 2']);
  await view.getByRole('combobox', { name: 'Sort items' }).selectOption('Name');
  await expect(files).toHaveText(['Página 2', 'Página 10']);
  await view.getByRole('textbox').fill('zoe');
  await expect(files).toHaveText(['Página 10']);
  await view.getByRole('textbox').fill('author');
  await expect(files).toHaveCount(0);
});

test('reaches NOrderList with one Tab and moves with the arrows', async ({
  page,
}) => {
  const list = region(page).getByRole('listbox', { name: 'Steps' });
  const option = (name: string) => list.getByRole('option', { name });
  await expect(list.locator('[tabindex="0"]')).toHaveCount(1);
  await option('Plan').focus();
  await page.keyboard.press('ArrowDown');
  await expect(option('Build')).toBeFocused();
  await page.keyboard.press('Space');
  await page.keyboard.press('End');
  await page.keyboard.press('Space');
  await expect(list.getByRole('option', { selected: true })).toHaveCount(2);
});

test('keeps the focus on the item that NOrderList moves', async ({ page }) => {
  const list = region(page).getByRole('listbox', { name: 'Steps' });
  const ship = list.getByRole('option', { name: 'Ship' });
  await ship.focus();
  await page.keyboard.press('Alt+ArrowUp');
  await page.keyboard.press('Alt+ArrowUp');
  await expect(list.getByRole('option')).toHaveText([/Ship/, /Plan/, /Build/]);
  await expect(ship).toBeFocused();
});

test('moves only the filtered items of NPickList and says so', async ({
  page,
}) => {
  const lists = region(page).locator('n-pick-list');
  const panel = lists.locator('.nn-pl-panel');
  await lists.getByRole('textbox', { name: 'Filter source' }).fill('aisle');
  await lists.getByRole('button', { name: 'Move all to target' }).click();
  await expect(panel.nth(1).locator('.nn-pl-item')).toHaveText([
    'Aisle 1',
    'Aisle 2',
  ]);
  await expect(lists.getByRole('status')).toHaveText(
    'Moved 2 item(s) to Taken seats',
  );
  await expect(panel.first()).toContainText('No items match filter');
  await lists.getByRole('textbox', { name: 'Filter source' }).fill('');
  await expect(panel.first().locator('.nn-pl-item')).toHaveText(['Window 1']);
});

test('fits NPickList on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  const panels = region(page).locator('n-pick-list .nn-pl-panel');
  const source = await box(panels.first());
  const target = await box(panels.nth(1));
  expect(target.y).toBeGreaterThan(source.y + source.height);
  expect(source.x + source.width).toBeLessThanOrEqual(360);
});

test('keeps the focus in NVirtualScroller when its row goes away', async ({
  page,
}) => {
  const list = region(page).getByRole('list', { name: 'Actions list' });
  await expect(list.getByRole('listitem').first()).toHaveAttribute(
    'aria-setsize',
    '500',
  );
  await list.getByRole('button', { name: 'Action 1', exact: true }).focus();
  await list.evaluate((element) => element.scrollTo(0, 4000));
  await expect(list).toBeFocused();
});

test('scrolls a wide NOrgChart from its first box', async ({ page }) => {
  const frame = region(page).getByTestId('org-frame');
  const viewport = frame.locator('.n-org-viewport');
  await expect(frame.getByText('Sales', { exact: true })).toHaveCount(2);
  const frameBox = await box(viewport);
  const first = await box(frame.locator('.nn-org-box', { hasText: 'Sales' }).first());
  expect(first.x).toBeGreaterThanOrEqual(frameBox.x);
  expect(frameBox.width).toBeLessThanOrEqual(320);
  await viewport.scrollIntoViewIfNeeded();
  await viewport.evaluate((element) => element.scrollTo(9999, 0));
  await expect(frame.getByText('Support')).toBeInViewport();
});
