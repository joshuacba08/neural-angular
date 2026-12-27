import { expect, type Page, test } from '@playwright/test';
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

const region = (page: Page) =>
  page.getByRole('region', { name: 'Signal forms' });
const field = (page: Page, name: string) =>
  region(page).locator(`[data-field="${name}"]`);
const press = (page: Page, name: string) =>
  region(page).getByRole('button', { name, exact: true }).click();
const model = async (page: Page) =>
  JSON.parse((await region(page).getByLabel('S model').textContent()) ?? '{}');

/** Each field and the error that it has at the start. */
const errors: Record<string, string> = {
  input: 'This field is required',
  textarea: 'Tell us more',
  password: 'This field is required',
  number: 'Enter 1 or more',
  otp: 'This field is required',
  tags: 'This field is required',
  autocomplete: 'This field is required',
  select: 'This field is required',
  multi: 'This field is required',
  listbox: 'This field is required',
  cascade: 'This field is required',
  tree: 'This field is required',
  date: 'This field is required',
  color: 'Choose another color',
  checkbox: 'This field is required',
  switch: 'This field is required',
  radio: 'This field is required',
  segments: 'This field is required',
  slider: 'Enter 20 or more',
  knob: 'Enter 20 or more',
  rating: 'Enter 1 or more',
  dropzone: 'This field is required',
  upload: 'This field is required',
};

for (const [name, message] of Object.entries(errors)) {
  test(`${name}: takes the focus and shows its error after it`, async ({
    page,
  }) => {
    const host = field(page, name);
    await expect(host).not.toContainText(message);

    await press(page, `S focus ${name}`);
    await expect(host.locator(':focus')).toHaveCount(1);
    await expect(host).not.toContainText(message);

    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await expect(host).toContainText(message);
  });
}

test('saving shows every error and goes to the first field', async ({
  page,
}) => {
  await press(page, 'S save');
  for (const [name, message] of Object.entries(errors)) {
    await expect.soft(field(page, name), name).toContainText(message);
  }
  await expect(field(page, 'input').getByRole('textbox')).toBeFocused();
  await expect(
    region(page).getByRole('textbox', { name: 'S input' }),
  ).toHaveAccessibleDescription('This field is required');

  await press(page, 'S reset');
  for (const [name, message] of Object.entries(errors)) {
    await expect.soft(field(page, name), name).not.toContainText(message);
  }
});

test('the rules of the form reach the fields', async ({ page }) => {
  const text = region(page).getByRole('textbox', { name: 'S textarea' });
  await expect(text).toHaveAttribute('required', '');
  await expect(text).toHaveAttribute('maxlength', '20');
  await expect(field(page, 'textarea')).toContainText('0 / 20');
  for (const [name, prefix] of [
    ['S slider', ''],
    ['S knob', 'aria-value'],
  ]) {
    const range = region(page).getByRole('slider', { name });
    await expect(range).toHaveAttribute(`${prefix}min`, '20');
    await expect(range).toHaveAttribute(`${prefix}max`, '50');
  }

  const mail = region(page).getByRole('textbox', { name: 'S input' });
  await mail.fill('ana');
  await mail.blur();
  await expect(field(page, 'input')).toContainText('Enter a valid email');
  await mail.fill('ana@example.com');
  await expect(mail).toHaveAccessibleDescription('');
  await expect(mail).not.toHaveAttribute('aria-invalid');
});

test('the fields change the model', async ({ page }) => {
  const area = region(page);
  await area.getByRole('textbox', { name: 'S password' }).fill('secret');
  await area.getByRole('spinbutton', { name: 'S number' }).fill('4');
  await area.getByRole('spinbutton', { name: 'S number' }).blur();
  await area.getByRole('checkbox', { name: 'S checkbox' }).check();
  await area.getByRole('switch', { name: 'S switch' }).click();
  await area.getByRole('radio', { name: 'Quito' }).check();
  await area.getByRole('button', { name: 'S toggle', exact: true }).click();
  await field(page, 'segments').getByRole('button', { name: 'Lima' }).click();
  await field(page, 'listbox').getByRole('option', { name: 'Quito' }).click();
  await field(page, 'select').getByRole('combobox').click();
  await page
    .locator('.cdk-overlay-container')
    .getByRole('option', { name: 'Lima' })
    .click();
  await field(page, 'rating').getByRole('button').nth(3).click();

  expect(await model(page)).toMatchObject({
    password: 'secret',
    number: 4,
    checkbox: true,
    switch: true,
    radio: 'quito',
    toggle: true,
    segments: 'Lima',
    listbox: 'Quito',
    select: 'lima',
    rating: 4,
  });
});

test('a disabled form disables every field', async ({ page }) => {
  await press(page, 'S lock');
  for (const name of Object.keys(errors)) {
    const enabled = await field(page, name).evaluate(
      (host) =>
        [
          ...host.querySelectorAll<HTMLElement>(
            'input, textarea, button, select, [tabindex="0"]',
          ),
        ].filter(
          (control) =>
            !control.matches(':disabled, [aria-disabled="true"]') &&
            !control.closest('[aria-disabled="true"]'),
        ).length,
    );
    expect.soft(enabled, name).toBe(0);
  }
  await press(page, 'S lock');
  await expect(
    region(page).getByRole('textbox', { name: 'S input' }),
  ).toBeEnabled();
});

/** Presses all that the field offers, with the pointer and with the keys. */
async function tryToChange(page: Page, name: string): Promise<void> {
  const controls = field(page, name).locator(
    'button:visible, input:visible, textarea:visible, [role="option"]:visible, [role="slider"]:visible',
  );
  for (let index = 0; index < (await controls.count()); index++) {
    await controls.nth(index).scrollIntoViewIfNeeded();
    await controls.nth(index).click({ force: true, timeout: 2_000 });
    const option = page
      .locator('.cdk-overlay-container')
      .locator('[role="option"], [role="treeitem"], [role="gridcell"] button');
    if (await option.count()) {
      await option.last().click();
    }
    await page.keyboard.press('Escape');
  }
  await press(page, `S focus ${name}`);
  for (const key of [
    'ArrowRight',
    'ArrowDown',
    'Space',
    '7',
    'Backspace',
    'Home',
  ]) {
    await page.keyboard.press(key);
  }
  await page.keyboard.press('Escape');
  await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
}

for (const name of [...Object.keys(errors), 'toggle']) {
  if (name === 'dropzone' || name === 'upload') {
    continue;
  }
  test(`${name}: keeps its value when the form is read-only`, async ({
    page,
  }) => {
    await press(page, 'S fill');
    await press(page, 'S freeze');
    const before = (await model(page))[name];
    // A read-only rating is an image, so it does not take the focus.
    if (name !== 'rating') {
      await press(page, `S focus ${name}`);
      await expect(field(page, name).locator(':focus')).toHaveCount(1);
    }
    await tryToChange(page, name);
    expect((await model(page))[name]).toEqual(before);
    await expect(page.locator('.cdk-overlay-backdrop')).toHaveCount(0);
  });
}

test('the same actions change the fields that are not read-only', async ({
  page,
}) => {
  await press(page, 'S fill');
  const before = await model(page);
  for (const name of [
    'number',
    'tags',
    'checkbox',
    'slider',
    'knob',
    'radio',
  ]) {
    await tryToChange(page, name);
  }
  const after = await model(page);
  for (const name of ['number', 'tags', 'slider', 'knob', 'radio']) {
    expect.soft(after[name], name).not.toEqual(before[name]);
  }
});

test('nobody can add files to a read-only form', async ({ page }) => {
  await press(page, 'S freeze');
  for (const name of ['dropzone', 'upload']) {
    await expect(
      field(page, name).locator('input[type="file"]'),
    ).toBeDisabled();
  }
});
