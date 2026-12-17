import { expect, type Page, test } from '@playwright/test';
import { join } from 'node:path';
import {
  addAndroidBridge,
  back,
  callsTo,
  emit,
} from '../external-angular-mobile-consumer/android-bridge';

// Set by tools/scripts/mobile-starter-check.mjs, which builds the template.
const files = process.env['STARTER_FILES'] as string;
const origin = 'http://mobile-starter.test';
let problems: string[];

test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) {
      problems.push(message.text());
    }
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) {
      problems.push(`Request to the network: ${url.href}`);
      return route.abort();
    }
    return route.fulfill({
      path: join(files, url.pathname === '/' ? 'index.html' : url.pathname),
    });
  });
});

test.afterEach(() => expect(problems).toEqual([]));

test('adds, edits, and deletes a task', async ({ page }) => {
  await page.goto(origin);
  await tab(page, 'Tasks');
  await page.getByRole('button', { name: 'New task' }).click();
  const sheet = page.getByRole('dialog', { name: 'New task' });
  const add = sheet.getByRole('button', { name: 'Add' });
  await sheet.getByLabel('Title').fill('   ');
  await expect(add).toBeDisabled();
  await sheet.getByLabel('Title').fill('Buy milk');
  await add.click();
  await expect(sheet).toHaveCount(0);

  await page.getByRole('link', { name: 'Buy milk' }).click();
  await expectTitle(page, 'Task');
  await expect(page.getByLabel('Title')).toHaveValue('Buy milk');
  await page.getByLabel('Title').fill('Buy bread');
  await page.getByRole('switch', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Task saved')).toBeVisible();

  await page.getByRole('button', { name: 'Go back' }).click();
  await expectTitle(page, 'Tasks');
  await page.getByRole('link', { name: 'Buy bread' }).click();
  await expect(page.getByRole('switch', { name: 'Done' })).toBeChecked();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expectTitle(page, 'Tasks');
  await expect(page.getByRole('link')).toHaveCount(3);
  // The list is only once in the history.
  await page.goBack();
  await expectTitle(page, 'Home');
});

test('opens a task from a link and goes back to the list', async ({ page }) => {
  await page.goto(`${origin}/#/tasks/1`);
  await expectTitle(page, 'Task');
  await expect(
    page.getByRole('button', { name: 'Tasks', exact: true }),
  ).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Go back' }).click();
  await expectTitle(page, 'Tasks');
});

test('says so when the task does not exist', async ({ page }) => {
  await page.goto(`${origin}/#/tasks/99`);
  await expect(page.getByText('This task does not exist')).toBeVisible();
});

test('keeps the theme after a restart', async ({ page }) => {
  await page.goto(origin);
  await tab(page, 'Settings');
  await page.getByRole('switch', { name: 'Dark theme' }).click();
  await expect(page.locator('html')).toHaveClass(/n-theme-light/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/n-theme-light/);
});

test('uses the phone on Android', async ({ page }) => {
  await addAndroidBridge(page);
  await page.goto(origin);
  await tab(page, 'Tasks');
  expect(await callsTo(page, 'Haptics.impact')).toEqual([{ style: 'LIGHT' }]);

  await page.getByRole('button', { name: 'New task' }).click();
  const sheet = page.getByRole('dialog', { name: 'New task' });
  await expect(sheet).toBeVisible();
  await back(page);
  await expect(sheet).toHaveCount(0);

  await emit(page, 'keyboardWillShow');
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await emit(page, 'keyboardWillHide');
  await expect(page.getByRole('navigation')).toBeVisible();

  await back(page);
  await expectTitle(page, 'Home');
  await back(page);
  expect(await callsTo(page, 'App.minimizeApp')).toHaveLength(1);
});

for (const width of [320, 375, 812]) {
  test(`fits a screen of ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    for (const path of ['/', '/tasks', '/tasks/1', '/settings']) {
      await page.goto(`${origin}/#${path}`);
      await expect(page.locator('main .page')).toBeVisible();
      const overflow = await page
        .locator('main')
        .evaluate((main) => main.scrollWidth - main.clientWidth);
      expect(overflow, path).toBe(0);
    }
  });
}

const tab = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('button', { name }).click();

const expectTitle = (page: Page, name: string) =>
  expect(
    page.getByRole('heading', { name, exact: true, level: 1 }),
  ).toBeVisible();
