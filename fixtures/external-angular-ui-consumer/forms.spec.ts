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

const probes = (page: Page) =>
  page.getByRole('region', { name: 'Form behavior' });

async function paste(field: Locator, text: string): Promise<void> {
  await field.evaluate((element, value) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', value);
    element.dispatchEvent(
      new ClipboardEvent('paste', {
        clipboardData,
        bubbles: true,
        cancelable: true,
      }),
    );
  }, text);
}

test('passes the native attributes of NInput and counts the text of NTextarea', async ({
  page,
}) => {
  const region = probes(page);
  const mail = region.getByRole('textbox', { name: 'Probe mail' });
  for (const [name, value] of [
    ['type', 'email'],
    ['name', 'mail'],
    ['autocomplete', 'email'],
    ['inputmode', 'email'],
    ['maxlength', '12'],
  ]) {
    await expect(mail).toHaveAttribute(name, value);
  }

  const notes = region.getByRole('textbox', { name: 'Probe notes' });
  await expect(notes).toHaveAccessibleDescription('Keep it short 3 / 10');
  await notes.press('End');
  await notes.pressSequentially('defghijklm');
  await expect(notes).toHaveValue('abcdefghij');
  await expect(notes).toHaveAccessibleDescription('Keep it short 10 / 10');
});

test('shows the mixed state of NCheckbox until the user changes it', async ({
  page,
}) => {
  const mixed = probes(page).getByRole('checkbox', { name: 'Probe mixed' });
  await expect(mixed).toBeChecked({ indeterminate: true });
  await mixed.click();
  await expect(mixed).toBeChecked();
  await expect(mixed).toBeChecked({ indeterminate: false });
});

test('changes controls that have no binding', async ({ page }) => {
  const region = probes(page);
  const toggle = region.getByRole('switch', { name: 'Probe loose switch' });
  await toggle.click();
  await expect(toggle).toBeChecked();

  const select = region.getByRole('combobox', { name: 'Probe loose select' });
  await select.click();
  await page
    .locator('.cdk-overlay-container')
    .getByRole('option', { name: 'Two' })
    .click();
  await expect(select).toHaveText('Two');

  const slider = region.getByRole('slider', { name: 'Probe loose slider' });
  await slider.press('ArrowRight');
  await expect(
    slider.locator('xpath=..').locator('.n-slider__value'),
  ).toHaveText('11');

  const rating = region.getByRole('group', { name: 'Probe loose rating' });
  await rating.getByRole('button', { name: '4 / 5' }).click();
  await expect(rating.getByRole('button', { name: '4 / 5' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  const number = region.getByRole('spinbutton', { name: 'Probe loose number' });
  await number.press('ArrowUp');
  await expect(number).toHaveValue('2');
});

test('reads a read-only NRating as one image and keeps a required score', async ({
  page,
}) => {
  const region = probes(page);
  await expect(
    region.getByRole('img', { name: 'Probe fixed rating: 4 / 5' }),
  ).toBeVisible();
  const score = region
    .getByRole('group', { name: /Probe required rating/ })
    .getByRole('button', { name: '3 / 5' });
  await score.click();
  await expect(score).toHaveAttribute('aria-pressed', 'true');
});

test('lets the user write a number before applying the range', async ({
  page,
}) => {
  const region = probes(page);
  const amount = region.getByRole('spinbutton', { name: 'Probe amount' });
  const value = region.getByLabel('Probe amount value');
  await amount.fill('');
  await amount.pressSequentially('15');
  await expect(amount).toHaveValue('15');
  await expect(value).toHaveText('15');

  await amount.fill('');
  await amount.pressSequentially('4');
  await expect(amount).toHaveValue('4');
  await amount.press('Tab');
  await expect(amount).toHaveValue('10');
  await expect(value).toHaveText('10');

  await amount.fill('12abc');
  await amount.press('Enter');
  await expect(amount).toHaveValue('12');

  const edits = region.getByLabel('Probe amount edits');
  const before = await edits.textContent();
  await amount.press('Tab');
  await expect(edits).toHaveText(before!);
});

test('steps NInputNumber with the keyboard, without rounding errors', async ({
  page,
}) => {
  const region = probes(page);
  const price = region.getByRole('spinbutton', { name: 'Probe price' });
  const value = region.getByLabel('Probe price value');
  await expect(price).toHaveAttribute('inputmode', 'decimal');
  await price.press('ArrowUp');
  await price.press('ArrowUp');
  await expect(price).toHaveValue('0.3');
  await expect(value).toHaveText('0.3');
  await price.press('PageDown');
  await expect(price).toHaveValue('-0.7');

  await price.fill('');
  await price.pressSequentially('-0.05');
  await expect(price).toHaveValue('-0.05');
  await expect(value).toHaveText('-0.05');

  await price.fill('');
  await price.pressSequentially('-');
  await price.press('Tab');
  await expect(price).toHaveValue('');
});

test('edits the middle of a masked text', async ({ page }) => {
  const mask = probes(page).getByRole('textbox', { name: 'Probe mask' });
  await mask.pressSequentially('123456');
  await expect(mask).toHaveValue('123-456');

  // A character that does not fit leaves the rest in place.
  await mask.press('Home');
  await mask.press('ArrowRight');
  await mask.pressSequentially('x');
  await expect(mask).toHaveValue('123-456');
  expect(
    await mask.evaluate((field: HTMLInputElement) => field.selectionStart),
  ).toBe(1);

  // Backspace goes through the separator.
  for (let count = 0; count < 3; count++) {
    await mask.press('ArrowRight');
  }
  await mask.press('Backspace');
  await mask.press('Backspace');
  await expect(mask).toHaveValue('124-56');

  // So does Delete.
  await mask.fill('123456');
  await mask.press('Home');
  for (let count = 0; count < 3; count++) {
    await mask.press('ArrowRight');
  }
  await mask.press('Delete');
  await mask.press('Delete');
  await expect(mask).toHaveValue('123-56');
});

test('spreads a code from autofill and clears it when the app resets it', async ({
  page,
}) => {
  const region = probes(page);
  const boxes = region
    .getByRole('group', { name: 'Probe code' })
    .getByRole('textbox');
  const value = region.getByLabel('Probe code value');
  await expect(boxes.nth(0)).toHaveAttribute('autocomplete', 'one-time-code');
  await expect(boxes.nth(1)).toHaveAttribute('autocomplete', 'off');
  await boxes.nth(0).fill('1234');
  await expect(value).toHaveText('1234');
  for (const [index, digit] of ['1', '2', '3', '4'].entries()) {
    await expect(boxes.nth(index)).toHaveValue(digit);
  }

  await boxes.nth(1).press('End');
  await boxes.nth(1).pressSequentially('9');
  await expect(value).toHaveText('1934');

  await region.getByRole('button', { name: 'Clear probe code' }).click();
  for (const box of await boxes.all()) {
    await expect(box).toHaveValue('');
  }
});

test('accepts pasted and short hex codes and can be emptied', async ({
  page,
}) => {
  const region = probes(page);
  const picker = region.getByRole('group', { name: 'Probe color' });
  const hex = picker.getByRole('textbox');
  const value = region.getByLabel('Probe color value');
  await expect(picker.getByRole('button')).toHaveCount(2);
  await hex.press('Control+A');
  await page.keyboard.insertText('#445566');
  await expect(hex).toHaveValue('445566');
  await expect(value).toHaveText('445566');
  await hex.fill('');
  await expect(hex).toHaveValue('');
  await hex.fill('08f');
  await hex.press('Tab');
  await expect(hex).toHaveValue('0088ff');
});

test('describes the strength of a password and marks the sign-in field', async ({
  page,
}) => {
  const region = probes(page);
  const signIn = region.getByLabel('Probe sign in');
  await expect(signIn).toHaveAttribute('autocomplete', 'current-password');
  await signIn.fill('anything');

  const secret = region.getByLabel('Probe new secret');
  await expect(secret).toHaveAttribute('autocomplete', 'new-password');
  await expect(secret).toHaveAttribute('spellcheck', 'false');
  for (const [text, strength] of [
    ['Ab1!', 'Weak'],
    ['aaaaaaaaaaaaaaaaaaaa', 'Weak'],
    ['Password', 'Medium'],
    ['Tr4vel-light', 'Strong'],
    ['correct horse battery staple', 'Strong'],
  ]) {
    await secret.fill(text);
    await expect(secret).toHaveAccessibleDescription(strength);
  }
});

test('keeps the focus in NInputTags at the limit and after removing a tag', async ({
  page,
}) => {
  const region = probes(page);
  const tags = region.getByRole('textbox', { name: 'Probe tags' });
  const value = region.getByLabel('Probe tags value');
  await tags.fill('two');
  await tags.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  await expect(value).toHaveText('one');
  await tags.press('Enter');
  await expect(value).toHaveText('one|two');
  await expect(tags).toBeFocused();
  await expect(tags).toHaveJSProperty('readOnly', true);
  await tags.press('Backspace');
  await expect(value).toHaveText('one');

  await region.getByRole('button', { name: 'Remove one' }).press('Enter');
  await expect(tags).toBeFocused();

  // On-screen keyboards only send the text.
  await page.keyboard.insertText('three,');
  await expect(value).toHaveText('three');
  await expect(tags).toHaveValue('');
});

test('filters every character with a global regular expression', async ({
  page,
}) => {
  const region = probes(page);
  const letters = region.getByRole('textbox', { name: 'Probe letters' });
  const valid = region.getByLabel('Probe letters valid');
  await letters.pressSequentially('azbc');
  await expect(letters).toHaveValue('abc');
  await page.keyboard.insertText('9');
  await expect(letters).toHaveValue('abc');

  await letters.press('Control+A');
  await paste(letters, '123');
  await expect(letters).toHaveValue('abc');
  await paste(letters, 'a1b2c3d4e5f');
  await expect(letters).toHaveValue('abcd');
  await expect(valid).toHaveText('true');
  // Text that arrives in another way is not blocked, but it is not valid.
  await letters.evaluate((field: HTMLInputElement) => {
    field.value = 'zz a';
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(valid).toHaveText('false');
});

test('scrolls the suggestions of NAutoComplete to the active one', async ({
  page,
}) => {
  const region = probes(page);
  const city = region.getByRole('combobox', { name: 'Probe city' });
  await city.focus();
  const list = page.getByRole('listbox', { name: 'Probe city' });
  expect((await list.boundingBox())!.height).toBeLessThanOrEqual(282);
  await city.press('ArrowUp');
  const last = list.getByRole('option', { name: 'City 40' });
  await expect(last).toBeInViewport();
  const [outer, inner] = [await list.boundingBox(), await last.boundingBox()];
  expect(inner!.y + inner!.height).toBeLessThanOrEqual(
    outer!.y + outer!.height,
  );
});

test('keeps the option of required single selections', async ({ page }) => {
  const region = probes(page);
  await region.getByRole('option', { name: 'Free' }).click();
  await expect(region.getByLabel('Probe plan value')).toHaveText('Free');
  await region.getByRole('option', { name: 'Team' }).click();
  await expect(region.getByLabel('Probe plan value')).toHaveText('Team');

  const day = region.getByRole('button', { name: 'Day', exact: true });
  const week = region.getByRole('button', { name: 'Week', exact: true });
  const before = (await day.boundingBox())!.width;
  await day.click();
  await expect(region.getByLabel('Probe view value')).toHaveText('Day');
  await week.click();
  await expect(region.getByLabel('Probe view value')).toHaveText('Week');
  expect((await day.boundingBox())!.width).toBeCloseTo(before, 0);
});

test('names an icon-only NToggleButton and snaps NKnob to its step', async ({
  page,
}) => {
  const region = probes(page);
  const mute = region.getByRole('button', { name: 'Probe mute' });
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');

  const knob = region.getByRole('slider', { name: 'Probe volume' });
  await knob.press('ArrowUp');
  await expect(knob).toHaveAttribute('aria-valuenow', '55');
  await knob.scrollIntoViewIfNeeded();
  const box = (await knob.boundingBox())!;
  await page.mouse.move(box.x + 40, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y + 27);
  await page.mouse.up();
  await expect(knob).toHaveAttribute('aria-valuenow', '60');
  const ids = await page
    .locator('n-knob linearGradient')
    .evaluateAll((items) => items.map((item) => item.id));
  expect(new Set(ids).size).toBe(ids.length);
});

for (const field of ['cascade', 'tree']) {
  test(`clears, requires and disables the ${field} select`, async ({
    page,
  }) => {
    const region = probes(page);
    const root = region.locator(`[data-field="probe-${field}"]`);
    const trigger = root.getByRole('combobox').first();
    const clear = root.getByRole('button', { name: 'Clear selection' });
    const tree = page.locator('.cdk-overlay-container').getByRole('tree');
    await expect(trigger.locator('button, [role="button"]')).toHaveCount(0);

    await region.getByRole('button', { name: 'Require probes' }).click();
    await expect(clear).toHaveCount(0);
    await trigger.click();
    await expect(tree).toBeVisible();
    await region
      .getByRole('button', { name: 'Disable probes' })
      .dispatchEvent('click');
    await expect(tree).toHaveCount(0);
  });

  test(`returns the focus after clearing the ${field} select`, async ({
    page,
  }) => {
    const root = probes(page).locator(`[data-field="probe-${field}"]`);
    const clear = root.getByRole('button', { name: 'Clear selection' });
    await clear.press('Enter');
    await expect(clear).toHaveCount(0);
    await expect(root.getByRole('combobox').first()).toBeFocused();
  });
}

test('filters NTreeSelect from the start, ignoring accents', async ({
  page,
}) => {
  const root = probes(page).locator('[data-field="probe-tree"]');
  const trigger = root.getByRole('combobox');
  const panel = page.locator('.n-tree-select__panel');
  const filter = panel.getByLabel('Filter tree options');
  await trigger.click();
  await expect(filter).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await expect(panel.getByRole('treeitem', { name: 'CV' })).toBeVisible();

  await filter.fill('musica');
  await expect(panel.getByRole('treeitem')).toHaveCount(1);
  await panel.getByRole('treeitem', { name: 'Música' }).click();
  await expect(filter).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.press('ArrowDown');
  await expect(filter).toHaveValue('');
});

test('leaves the last day of a range with times out of its inside', async ({
  page,
}) => {
  const inside = probes(page).locator('n-datepicker .dp-range');
  await expect(inside).toHaveText(['11']);
});

test('places each icon of NIconField on its side', async ({ page }) => {
  const region = probes(page);
  const box = async (id: string) =>
    (await region.getByTestId(id).boundingBox())!;
  const field = await box('probe-icons');
  const prefix = await box('probe-prefix');
  const suffix = await box('probe-suffix');
  expect(prefix.x - field.x).toBeCloseTo(13, 0);
  expect(field.x + field.width - suffix.x - suffix.width).toBeCloseTo(13, 0);
});

test('hides the placeholder under a resting NFloatLabel', async ({ page }) => {
  const field = probes(page).getByLabel('Probe float');
  const color = () =>
    field.evaluate(
      (element) => getComputedStyle(element, '::placeholder').color,
    );
  expect(await color()).toBe('rgba(0, 0, 0, 0)');
  await field.focus();
  expect(await color()).not.toBe('rgba(0, 0, 0, 0)');
});

test('gives every part of NInputGroup the same height and shared borders', async ({
  page,
}) => {
  const group = probes(page).getByTestId('probe-group');
  const boxes = await Promise.all(
    [
      group.locator('.n-input-group-addon'),
      group.getByRole('textbox'),
      group.getByRole('combobox'),
      group.getByRole('button', { name: 'Probe verify' }),
    ].map(async (part) => (await part.boundingBox())!),
  );
  for (const [index, box] of boxes.entries()) {
    expect(box.height).toBe(44);
    expect(box.y).toBe(boxes[0].y);
    if (index > 0) {
      const previous = boxes[index - 1];
      expect(box.x).toBeCloseTo(previous.x + previous.width - 1, 0);
    }
  }
});

const panels = (page: Page) =>
  page.getByRole('region', { name: 'Field panels' });

const isBelow = async (panel: Locator, field: Locator) => {
  const [inner, outer] = [await panel.boundingBox(), await field.boundingBox()];
  return Math.round(inner!.y - outer!.y - outer!.height);
};

test('shows the field panels outside of a container that clips them', async ({
  page,
}) => {
  const region = panels(page);
  const box = region.getByTestId('clip-box');
  await box.scrollIntoViewIfNeeded();
  const bottom = async () => {
    const { y, height } = (await box.boundingBox())!;
    return y + height;
  };

  const city = region.getByRole('combobox', { name: 'Boxed city' });
  await city.click();
  const cities = page.getByRole('listbox', { name: 'Boxed city' });
  const list = (await cities.boundingBox())!;
  expect(list.y + list.height).toBeGreaterThan(await bottom());
  expect(list.width).toBeCloseTo((await city.boundingBox())!.width, 0);
  // The click fails if the container clips or covers the option.
  await cities.getByRole('option', { name: 'Madrid' }).click();
  await expect(city).toHaveValue('Madrid');
  await expect(city).toBeFocused();

  const zone = region.getByRole('combobox', { name: 'Boxed zone' });
  await zone.click();
  const zones = page.getByRole('tree', { name: 'Boxed zone' });
  await zones.getByRole('treeitem', { name: 'Asia' }).click();
  await zones.getByRole('treeitem', { name: 'Japan' }).click();
  await expect(region.getByLabel('Boxed zone value')).toHaveText('jp');
  await expect(zone).toBeFocused();

  const folder = region.getByRole('combobox', { name: 'Boxed folder' });
  await folder.click();
  const folders = page.getByRole('tree', { name: 'Boxed folder' });
  await folders.getByRole('treeitem', { name: 'Spreadsheets' }).click();
  await expect(region.getByLabel('Boxed folder value')).toHaveText(
    'spreadsheets',
  );
  await expect(folder).toBeFocused();
});

test('keeps the suggestions next to the field while its container scrolls', async ({
  page,
}) => {
  const region = panels(page);
  const box = region.getByTestId('clip-box');
  const city = region.getByRole('combobox', { name: 'Boxed city' });
  const list = page.getByRole('listbox', { name: 'Boxed city' });
  // In the middle of the screen, so the list always fits below.
  await box.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await city.focus();
  await expect.poll(() => isBelow(list, city)).toBe(8);
  const before = (await list.boundingBox())!.y;
  await box.evaluate((element) => element.scrollBy(0, 20));
  await expect.poll(async () => (await list.boundingBox())!.y).toBe(before - 20);
  expect(await isBelow(list, city)).toBe(8);

  await box.evaluate((element) => element.scrollTo(0, 300));
  await expect(list).toHaveCount(0);
});

test('keeps the columns of NCascadeSelect in place at the edge of the screen', async ({
  page,
}) => {
  const zone = panels(page).getByRole('combobox', { name: 'Edge zone' });
  await zone.click();
  const tree = page.getByRole('tree', { name: 'Edge zone' });
  const europe = tree.getByRole('treeitem', { name: 'Europe' });
  await expect(europe).toBeVisible();
  const before = (await europe.boundingBox())!;
  await tree.getByRole('treeitem', { name: 'Spain' }).hover();
  await expect(tree.getByRole('treeitem', { name: 'Madrid' })).toBeInViewport({
    ratio: 1,
  });
  expect(await europe.boundingBox()).toEqual(before);

  // The reserved space beside the open columns also closes the panel.
  await tree.getByRole('treeitem', { name: 'Asia' }).hover();
  const panel = (await tree.boundingBox())!;
  await page.mouse.click(panel.x + panel.width + 40, panel.y + 20);
  await expect(tree).toHaveCount(0);
});

test('moves the panel of NTreeSelect when its chips need more lines', async ({
  page,
}) => {
  const folders = panels(page).getByRole('combobox', {
    name: 'Growing folders',
  });
  await folders.evaluate((element) =>
    element.scrollIntoView({ block: 'center' }),
  );
  await folders.click();
  const tree = page.getByRole('tree', { name: 'Growing folders' });
  await expect.poll(() => isBelow(tree, folders)).toBe(9);
  const height = (await folders.boundingBox())!.height;
  for (const name of ['Documents', 'Photographs', 'Recordings']) {
    await tree.getByRole('treeitem', { name }).click();
  }
  expect((await folders.boundingBox())!.height).toBeGreaterThan(height);
  await expect.poll(() => isBelow(tree, folders)).toBe(9);
});

for (const [name, label] of [
  ['NCascadeSelect', 'Edge zone'],
  ['NTreeSelect', 'Growing folders'],
]) {
  test(`leaves ${name} with Tab and closes it from outside`, async ({
    page,
  }) => {
    const region = panels(page);
    const field = region.getByRole('combobox', { name: label });
    const tree = page.getByRole('tree', { name: label });
    await field.press('ArrowDown');
    await expect(tree).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(tree).toHaveCount(0);
    await expect(
      name === 'NCascadeSelect'
        ? region.getByRole('combobox', { name: 'Growing folders' })
        : region.getByRole('button', { name: 'After panels' }),
    ).toBeFocused();

    await field.click();
    await expect(tree).toBeVisible();
    // The backdrop takes clicks one frame after the panel shows.
    await page.locator('.cdk-overlay-backdrop-showing').waitFor();
    await page.mouse.click(2, 2);
    await expect(tree).toHaveCount(0);
  });

  test(`closes ${name} with Escape before its dialog`, async ({ page }) => {
    await page.getByRole('button', { name: 'Open dialog' }).click();
    const dialog = page.getByRole('dialog', { name: 'Test dialog' });
    const field = dialog.getByRole('combobox', {
      name: name === 'NCascadeSelect' ? 'Overlay zone' : 'Overlay folder',
    });
    const tree = page.getByRole('tree');
    await field.press('ArrowDown');
    await expect(tree.last()).toBeVisible();
    await expect(field).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(field).toHaveAttribute('aria-expanded', 'false');
    await expect(field).toBeFocused();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });
}
