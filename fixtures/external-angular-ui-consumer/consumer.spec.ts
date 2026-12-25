import { expect, type Locator, type Page, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const origin = 'http://ui-consumer.test';
const browserFiles = join(__dirname, 'dist/browser');

test.beforeEach(async ({ page }) => {
  // Serve the compiled application through interception so no server is needed.
  await page.route(`${origin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: join(browserFiles, path === '/' ? 'index.html' : path),
    });
  });
  await page.clock.setFixedTime(new Date('2026-01-31T12:00:00Z'));
  await page.goto(origin);
});

test('binds NInput to Reactive Forms and preserves its standalone API', async ({
  page,
}) => {
  const field = page.getByRole('textbox', { name: 'Display name' });
  const value = page.getByLabel('Form value', { exact: true });
  const edits = page.getByLabel('Form edits');

  await expect(field).toHaveValue('Initial name');
  await expect(edits).toHaveText('0');
  await field.fill('Edited name');
  await expect(value).toHaveText('Edited name');
  await expect(edits).toHaveText('1');

  await page
    .getByRole('button', { name: 'Set form value', exact: true })
    .click();
  await expect(field).toHaveValue('From form');
  await page.getByRole('button', { name: 'Reset form value' }).click();
  await expect(field).toHaveValue('');
  await expect(value).toHaveText('(null)');
  await expect(edits).toHaveText('1');
  await expect(field).not.toHaveAttribute('aria-invalid');
  await field.focus();
  await field.press('Tab');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Name is required')).toBeVisible();

  await page.getByRole('button', { name: 'Disable field' }).click();
  await expect(field).toBeDisabled();
  await expect(field.locator('..')).toHaveClass(/n-field--disabled/);
  await page.getByRole('button', { name: 'Enable field' }).click();
  await expect(field).toBeEnabled();

  const blurField = page.getByRole('textbox', { name: 'Blur update' });
  const blurValue = page.getByLabel('Blur form value');
  await blurField.fill('Pending');
  await expect(blurField).toHaveValue('Pending');
  await expect(blurValue).toHaveText('Initial blur');
  await blurField.press('Tab');
  await expect(blurValue).toHaveText('Pending');

  const standalone = page.getByRole('textbox', { name: 'Standalone name' });
  await expect(standalone).toHaveValue('Standalone initial');
  await standalone.fill('Standalone edit');
  await expect(page.getByLabel('Standalone value')).toHaveText(
    'Standalone edit',
  );
  await page.getByRole('button', { name: 'Set standalone value' }).click();
  await expect(standalone).toHaveValue('Standalone update');
});

test('commits a composed string to the form when composition ends', async ({
  page,
}) => {
  const field = page.getByRole('textbox', { name: 'Display name' });
  const value = page.getByLabel('Form value', { exact: true });
  await field.dispatchEvent('compositionstart');
  await field.fill('日本語');
  await expect(value).toHaveText('Initial name');
  await expect(page.getByLabel('Form edits')).toHaveText('1');
  await field.dispatchEvent('compositionend');
  await expect(value).toHaveText('日本語');
  await expect(page.getByLabel('Form edits')).toHaveText('1');
});

test('binds NTextarea to Reactive Forms and preserves its standalone API', async ({
  page,
}) => {
  const field = page.getByRole('textbox', { name: 'Review notes' });
  const value = page.getByLabel('Notes value', { exact: true });
  const edits = page.getByLabel('Notes edits');

  await expect(field).toHaveValue('First line\nSecond line');
  await field.fill('New notes');
  await expect(value).toHaveText('New notes');
  await expect(edits).toHaveText('1');
  await page.getByRole('button', { name: 'Write notes' }).click();
  await expect(field).toHaveValue('From form');
  await page.getByRole('button', { name: 'Reset notes' }).click();
  await expect(field).toHaveValue('');
  await expect(value).toHaveText('(null)');
  await expect(edits).toHaveText('1');
  await expect(field).not.toHaveAttribute('aria-invalid');
  await field.focus();
  await field.press('Tab');
  await expect(field).toHaveAttribute('aria-invalid', 'true');

  await page.getByRole('button', { name: 'Disable notes' }).click();
  await expect(field).toBeDisabled();
  await page.getByRole('button', { name: 'Enable notes' }).click();
  await expect(field).toBeEnabled();

  const standalone = page.getByRole('textbox', {
    name: 'Standalone notes',
    exact: true,
  });
  await expect(standalone).toHaveValue('Initial notes');
  await standalone.fill('Edited notes');
  await expect(page.getByLabel('Standalone notes value')).toHaveText(
    'Edited notes',
  );
});

test('binds NSelect to Reactive Forms and preserves its standalone API', async ({
  page,
}) => {
  const field = page.getByRole('combobox', { name: 'Review model' });
  const value = page.getByLabel('Model value', { exact: true });
  const edits = page.getByLabel('Model edits');

  await expect(field).toHaveText('Lite');
  await field.press('ArrowDown');
  await expect(page.getByRole('option', { name: 'Lite' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(
    page.getByRole('option', { name: 'Experimental' }),
  ).toBeDisabled();
  await field.press('ArrowDown');
  await field.press('Enter');
  await expect(field).toHaveText('Pro');
  await expect(edits).toHaveText('1');
  await expect(value).toHaveText('lite');
  await field.press('Tab');
  await expect(value).toHaveText('pro');

  await page.getByRole('button', { name: 'Reset model' }).click();
  await expect(field).toHaveText('Choose model');
  await expect(value).toHaveText('(null)');
  await expect(field).not.toHaveAttribute('aria-invalid');
  await field.focus();
  await field.press('Tab');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await page.getByRole('button', { name: 'Set model to Pro' }).click();
  await expect(field).toHaveText('Pro');
  await expect(edits).toHaveText('1');

  await field.click();
  await page.getByRole('option', { name: 'Lite' }).click();
  await expect(field).toBeFocused();
  await expect(field).toHaveText('Lite');
  await expect(value).toHaveText('pro');
  await field.press('Tab');
  await expect(value).toHaveText('lite');
  await expect(edits).toHaveText('2');

  await field.click();
  const panel = page.getByRole('listbox', { name: 'Review model' });
  await expect(panel).toBeVisible();
  await page
    .getByRole('button', { name: 'Disable model' })
    .dispatchEvent('click');
  await expect(field).toBeDisabled();
  await expect(panel).toHaveCount(0);
  await page.getByRole('button', { name: 'Enable model' }).click();
  await expect(field).toBeEnabled();

  const standalone = page.getByRole('combobox', { name: 'Standalone model' });
  await expect(standalone).toHaveText('Pro');
  await standalone.click();
  await page.getByRole('option', { name: 'Lite' }).click();
  await expect(standalone).toHaveText('Lite');
  await expect(page.getByLabel('Standalone model value')).toHaveText('lite');

  const optional = page.getByRole('combobox', { name: 'Optional model' });
  await expect(optional).toHaveText('');
  await page.getByRole('button', { name: 'Set empty string' }).click();
  await expect(optional).toHaveText('Explicitly empty');
  await page.getByRole('button', { name: 'Clear optional model' }).click();
  await expect(optional).toHaveText('');
});

test('navigates the NSelect popup by keyboard and keeps the active option visible', async ({ page }) => {
  const settings = page.getByRole('region', { name: 'Preset settings' });
  const field = settings.getByRole('combobox', { name: 'Rendering preset' });
  const panel = page.getByRole('listbox', { name: 'Rendering preset' });
  const standard = panel.getByRole('option', { name: 'Standard' });
  const premium = panel.getByRole('option', { name: 'Premium' });
  const zenith = panel.getByRole('option', { name: 'Zenith' });
  const value = settings.getByLabel('Preset form value');
  const edits = settings.getByLabel('Preset edits');
  const active = 'aria-activedescendant';

  await expect(field).toHaveAccessibleDescription('Choose a rendering preset');
  await expect(field).toHaveAttribute('aria-expanded', 'false');
  await expect(field).not.toHaveAttribute('aria-controls');
  await field.press('End');
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute('aria-controls', (await panel.getAttribute('id'))!);
  await expect(field).toHaveAttribute(active, (await zenith.getAttribute('id'))!);
  await expect(zenith).toBeInViewport();
  await expect.poll(() => panel.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect(standard).toHaveAttribute('aria-selected', 'true');
  await expect(zenith).toHaveAttribute('aria-selected', 'false');
  await expect(value).toHaveText('standard');

  await page.keyboard.press('Home');
  await expect(field).toHaveAttribute(active, (await standard.getAttribute('id'))!);
  await expect(panel.getByRole('option', { name: 'Archived' })).toBeDisabled();
  await page.keyboard.type('pre');
  await expect(field).toHaveAttribute(active, (await premium.getAttribute('id'))!);
  await expect(panel.getByRole('option', { name: 'Preview' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(field).toBeFocused();
  await expect(panel).toHaveCount(0);
  await expect(field).not.toHaveAttribute(active);
  await expect(edits).toHaveText('0');

  await page.keyboard.press('z');
  await expect(field).toHaveAttribute(active, (await zenith.getAttribute('id'))!);
  await page.keyboard.press('Enter');
  await expect(field).toHaveText('Zenith');
  await expect(edits).toHaveText('1');
  await expect(value).toHaveText('standard');
  await page.keyboard.press('Tab');
  await expect(value).toHaveText('zenith');

  await field.press('End');
  await expect(field).toHaveAttribute(active, (await zenith.getAttribute('id'))!);
  const limit = settings.getByRole('button', { name: 'Limit presets' });
  await limit.dispatchEvent('click');
  await expect(zenith).toHaveCount(0);
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute(active, (await standard.getAttribute('id'))!);
  await page.keyboard.press('Tab');
  await expect(limit).toBeFocused();
  await expect(panel).toHaveCount(0);
  await expect(value).toHaveText('zenith');
  await expect(edits).toHaveText('1');

  await field.press('Home');
  await expect(panel).toBeVisible();
  await limit.focus();
  await expect(panel).toHaveCount(0);
});

test('dismisses the NSelect popup before closing the enclosing dialog', async ({ page }) => {
  await page.getByRole('button', { name: 'Open dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Test dialog' });
  const field = dialog.getByRole('combobox', { name: 'Overlay model' });
  const panel = page.getByRole('listbox', { name: 'Overlay model' });
  await field.press('ArrowDown');
  await expect(panel).toBeVisible();
  await field.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(field).toBeFocused();
  await field.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('binds NInputNumber to Reactive Forms and preserves numeric valueChange', async ({
  page,
}) => {
  const settings = page.getByRole('region', { name: 'Quantity settings' });
  const field = settings.getByRole('spinbutton', { name: 'Quantity' });
  const value = settings.getByLabel('Quantity value');
  const edits = settings.getByLabel('Quantity edits');
  const increase = settings.getByRole('button', { name: 'Increase' });

  await expect(field).toHaveValue('2');
  await field.fill('5');
  await increase.click();
  await expect(field).toHaveValue('6');
  await expect(value).toHaveText('2');
  await expect(settings.getByLabel('Quantity touched')).toHaveText('false');
  await increase.press('Tab');
  await expect(value).toHaveText('6');
  await expect(settings.getByLabel('Quantity touched')).toHaveText('true');

  await field.fill('99');
  await expect(field).toHaveValue('10');
  await field.fill('120');
  await expect(field).toHaveValue('10');
  await expect(increase).toBeDisabled();
  await field.press('Tab');
  await expect(value).toHaveText('10');
  await expect(edits).toHaveText('4');

  await field.fill('');
  await expect(field).not.toHaveAttribute('aria-valuenow');
  await field.press('Tab');
  await expect(increase).toBeFocused();
  await increase.press('Tab');
  await expect(value).toHaveText('(null)');
  await settings
    .getByRole('button', { name: 'Set quantity', exact: true })
    .click();
  await expect(field).toHaveValue('8');
  await settings.getByRole('button', { name: 'Reset quantity' }).click();
  await expect(field).toHaveValue('');
  await expect(value).toHaveText('(null)');
  await expect(edits).toHaveText('4');

  await settings.getByRole('button', { name: 'Disable quantity' }).click();
  await expect(field).toBeDisabled();
  await expect(increase).toBeDisabled();
  await expect(
    settings.getByRole('button', { name: 'Decrease' }),
  ).toBeDisabled();
  await settings.getByRole('button', { name: 'Enable quantity' }).click();
  await expect(field).toBeEnabled();

  const standalone = page.getByRole('spinbutton', {
    name: 'Standalone quantity',
  });
  await expect(standalone).toHaveValue('3');
  await standalone.fill('7');
  await expect(page.getByLabel('Standalone quantity value')).toHaveText('7');
  await standalone.fill('');
  await expect(page.getByLabel('Standalone quantity value')).toHaveText('0');
});

test('binds a single NDatePicker date and preserves its standalone outputs', async ({
  page,
}) => {
  const section = page.getByRole('region', { name: 'Date control' });
  await expect(section.getByRole('grid', { name: 'March 2026' })).toBeVisible();
  await expect(section.getByRole('gridcell', { selected: true })).toHaveText(
    '10',
  );
  await section
    .getByRole('button', { name: 'Wednesday, March 11, 2026' })
    .click();
  await expect(section.getByLabel('Date value')).toHaveText('2026-03-11');
  await expect(section.getByLabel('Date selected')).toHaveText('2026-03-11');
  await expect(section.getByLabel('Date edits')).toHaveText('1');

  await section.getByRole('button', { name: 'Set date', exact: true }).click();
  await expect(section.getByRole('grid', { name: 'April 2026' })).toBeVisible();
  await expect(section.getByRole('gridcell', { selected: true })).toHaveText(
    '15',
  );
  await section.getByRole('button', { name: 'Reset date' }).click();
  await expect(section.getByLabel('Date value')).toHaveText('(null)');
  await expect(section.getByRole('gridcell', { selected: true })).toHaveCount(
    0,
  );
  await expect(section.getByLabel('Date edits')).toHaveText('1');

  await section.getByRole('button', { name: 'Disable date' }).click();
  await expect(section.getByRole('grid')).toHaveAttribute('aria-disabled', 'true');
  await expect(section.getByRole('grid').locator('button[tabindex="0"]')).toHaveCount(0);
  await expect(
    section.getByRole('button', { name: 'Next month' }),
  ).toBeDisabled();
  await expect(
    section.getByRole('button', { name: 'Wednesday, April 15, 2026' }),
  ).toBeDisabled();
  await expect(section.getByRole('button', { name: 'Today' })).toBeDisabled();
  await expect(section.getByRole('button', { name: 'Apply' })).toBeDisabled();
  await section.getByRole('button', { name: 'Enable date' }).click();
  await expect(section.getByRole('button', { name: 'Today' })).toBeEnabled();

  const standalone = page.getByRole('region', { name: 'Standalone date' });
  await standalone.getByRole('button', { name: 'Today' }).click();
  await expect(standalone.getByLabel('Standalone date value')).toHaveText(
    '2026-01-31',
  );
  await expect(standalone.getByLabel('Standalone date selected')).toHaveText(
    '2026-01-31',
  );
  await standalone.getByRole('button', { name: 'Apply' }).click();
  await expect(standalone.getByLabel('Standalone date applied')).toHaveText(
    '2026-01-31',
  );
});

test('binds NDatePicker ranges and defers form updates until focus leaves the calendar', async ({
  page,
}) => {
  const section = page.getByRole('region', { name: 'Range control' });
  const value = section.getByLabel('Range value');
  const apply = section.getByRole('button', { name: 'Apply' });

  await expect(value).toHaveText('2026-01-30 — (null)');
  await expect(section.getByRole('gridcell', { selected: true })).toHaveText(
    '30',
  );
  await section
    .getByRole('button', { name: 'Saturday, January 31, 2026' })
    .press('Enter');
  await expect(section.getByRole('gridcell', { selected: true })).toHaveText([
    '30',
    '31',
  ]);
  await apply.click();
  await expect(section.getByLabel('Applied range')).toHaveText(
    '2026-01-30 — 2026-01-31',
  );
  await expect(value).toHaveText('2026-01-30 — (null)');
  await expect(section.getByLabel('Range touched')).toHaveText('false');
  await apply.press('Tab');
  await expect(value).toHaveText('2026-01-30 — 2026-01-31');
  await expect(section.getByLabel('Range touched')).toHaveText('true');
  await section.getByRole('button', { name: 'Reset range' }).click();
  await expect(value).toHaveText('(null)');
  await expect(section.getByRole('gridcell', { selected: true })).toHaveCount(
    0,
  );
});

test('binds NMultiSelect to Reactive Forms and preserves selection events', async ({
  page,
}) => {
  const settings = page.getByRole('region', { name: 'Tag settings' });
  const add = settings.getByRole('button', { name: 'Tags, + Add', exact: true });
  const value = settings.getByLabel('Tag value');
  const edits = settings.getByLabel('Tag edits');
  const chooseGamma = settings.getByRole('button', { name: 'Choose Gamma' });

  await expect(value).toHaveText('Alpha');
  await expect(
    settings.getByRole('button', { name: 'Remove Alpha' }),
  ).toBeVisible();
  await add.press('Enter');
  await expect(page.getByRole('option', { name: 'Alpha', exact: true })).toHaveAttribute('aria-selected', 'true');
  await page
    .getByRole('option', { name: 'Beta', exact: true })
    .press('Space');
  await expect(
    settings.getByRole('button', { name: 'Remove Beta' }),
  ).toBeVisible();
  await expect(settings.getByLabel('Tag select event')).toHaveText(
    'Alpha, Beta',
  );
  await settings
    .locator('.nn-msel-chips')
    .click({ position: { x: 220, y: 12 } });
  await expect(add).toHaveAttribute('aria-expanded', 'false');
  await expect(settings.getByLabel('Tag touched')).toHaveText('false');
  await add.click();
  await settings.getByRole('button', { name: 'Remove Alpha' }).click();
  await expect(add).toBeFocused();
  await expect(settings.getByLabel('Tag select event')).toHaveText('Beta');
  await expect(edits).toHaveText('2');
  await expect(value).toHaveText('Alpha');
  await expect(settings.getByLabel('Tag touched')).toHaveText('false');
  await chooseGamma.focus();
  await expect(value).toHaveText('Beta');
  await expect(settings.getByLabel('Tag touched')).toHaveText('true');
  await expect(add).toHaveAttribute('aria-expanded', 'false');

  await chooseGamma.click();
  await expect(value).toHaveText('Gamma');
  const removeGamma = settings.getByRole('button', { name: 'Remove Gamma' });
  await expect(removeGamma).toBeVisible();
  await add.click();
  await expect(add).toHaveAttribute('aria-expanded', 'true');
  await settings
    .getByRole('button', { name: 'Disable tags' })
    .dispatchEvent('click');
  await expect(add).toHaveAttribute('aria-expanded', 'false');
  await expect(add).toBeDisabled();
  await expect(removeGamma).toBeDisabled();
  await settings.getByRole('button', { name: 'Enable tags' }).click();
  await expect(removeGamma).toBeEnabled();
  await settings.getByRole('button', { name: 'Reset tags' }).click();
  await expect(value).toHaveText('(null)');
  await expect(
    settings.getByRole('button', { name: 'Tags, Choose tags' }),
  ).toBeVisible();
  await expect(edits).toHaveText('2');
  await expect(settings.getByLabel('Tag select event')).toHaveText('Beta');

  const standalone = page.getByRole('region', { name: 'Standalone tags' });
  await expect(standalone.getByLabel('Color value')).toHaveText('red');
  await standalone.getByRole('button', { name: '+ Add', exact: true }).click();
  await page.getByRole('option', { name: 'green', exact: true }).click();
  await expect(standalone.getByLabel('Color value')).toHaveText('red, green');
  await expect(standalone.getByLabel('Color select event')).toHaveText(
    'red, green',
  );
});

test('navigates the NMultiSelect listbox without changing selection until activation', async ({ page }) => {
  const settings = page.getByRole('region', { name: 'Tag settings' });
  const trigger = settings.getByRole('button', { name: 'Tags, + Add' });
  const list = page.getByRole('listbox', { name: 'Tags' });
  const alpha = list.getByRole('option', { name: 'Alpha' });
  const beta = list.getByRole('option', { name: 'Beta' });
  const gamma = list.getByRole('option', { name: 'Gamma' });
  const omega = list.getByRole('option', { name: 'Omega' });
  const value = settings.getByLabel('Tag value');
  const touched = settings.getByLabel('Tag touched');
  const selection = settings.getByLabel('Tag select event');

  await expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toHaveAccessibleDescription('1 selected');
  await trigger.press('ArrowDown');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(trigger).toHaveAttribute('aria-controls', (await list.getAttribute('id'))!);
  await expect(list).toHaveAttribute('aria-multiselectable', 'true');
  await expect(alpha).toBeFocused();
  await expect(alpha).toHaveAttribute('aria-selected', 'true');

  await page.keyboard.press('ArrowDown');
  await expect(beta).toBeFocused();
  await expect(alpha).toHaveAttribute('tabindex', '-1');
  await expect(beta).toHaveAttribute('tabindex', '0');
  await expect(beta).toHaveAttribute('aria-selected', 'false');
  await expect(selection).toHaveText('');
  await page.keyboard.press('Space');
  await expect(beta).toHaveAttribute('aria-selected', 'true');
  await expect(alpha).toHaveAttribute('aria-selected', 'true');
  await expect(trigger).toHaveAccessibleDescription('2 selected');
  await expect(selection).toHaveText('Alpha, Beta');

  await page.keyboard.press('End');
  await expect(omega).toBeFocused();
  await expect(omega).toBeInViewport();
  await page.keyboard.press('Home');
  await expect(alpha).toBeFocused();
  await page.keyboard.press('g');
  await expect(gamma).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(gamma).toHaveAttribute('aria-selected', 'true');
  await expect(selection).toHaveText('Alpha, Beta, Gamma');
  await expect(value).toHaveText('Alpha');
  await expect(touched).toHaveText('false');

  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(list).toHaveCount(0);
  await expect(trigger).not.toHaveAttribute('aria-controls');
  await page.keyboard.press('ArrowUp');
  await expect(omega).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(trigger).toBeFocused();
  await expect(list).toHaveCount(0);
  await expect(touched).toHaveText('false');

  await page.keyboard.press('Enter');
  await expect(alpha).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(settings.getByRole('button', { name: 'Choose Gamma' })).toBeFocused();
  await expect(list).toHaveCount(0);
  await expect(value).toHaveText('Alpha, Beta, Gamma');
  await expect(touched).toHaveText('true');
});

test('binds NSwitch to Reactive Forms and preserves checkedChange', async ({
  page,
}) => {
  const settings = page.getByRole('form', { name: 'Notification settings' });
  const field = settings.getByRole('switch');
  const value = settings.getByLabel('Notification value');
  const edits = settings.getByLabel('Notification edits');
  const enable = settings.getByRole('button', { name: 'Enable notifications' });

  await expect(field).toBeChecked();
  await expect(field).toBeDisabled();
  await enable.click();
  await expect(field).toBeEnabled();
  await field.press('Space');
  await expect(field).not.toBeChecked();
  await expect(value).toHaveText('false');
  await expect(edits).toHaveText('1');
  await expect(settings.getByLabel('Notification touched')).toHaveText('false');
  await field.press('Tab');
  await expect(settings.getByLabel('Notification touched')).toHaveText('true');

  await settings
    .getByRole('button', { name: 'Set notifications', exact: true })
    .click();
  await expect(field).toBeChecked();
  await settings.getByRole('button', { name: 'Reset notifications' }).click();
  await expect(field).not.toBeChecked();
  await expect(value).toHaveText('(null)');
  await expect(edits).toHaveText('1');
  await settings.getByRole('button', { name: 'Disable notifications' }).click();
  await expect(field).toBeDisabled();
  await enable.click();
  await field.click();
  await expect(value).toHaveText('true');
  await expect(edits).toHaveText('2');

  const standalone = page.getByRole('region', {
    name: 'Standalone notifications',
  });
  const standaloneSwitch = standalone.getByRole('switch');
  await expect(standaloneSwitch).toBeChecked();
  await standaloneSwitch.click();
  await expect(standaloneSwitch).not.toBeChecked();
  await expect(
    standalone.getByLabel('Standalone notification value'),
  ).toHaveText('false');
});

test('binds NPassword to Reactive Forms without touching the control when toggling visibility', async ({
  page,
}) => {
  const settings = page.getByRole('region', { name: 'Password settings' });
  const field = settings.getByLabel('Test password');
  const value = settings.getByLabel('Password value');
  const edits = settings.getByLabel('Password edits');
  const show = settings.getByRole('button', { name: 'Show password' });
  const hide = settings.getByRole('button', { name: 'Hide password' });

  await expect(field).toHaveAttribute('type', 'password');
  await expect(field).toHaveValue('weak');
  await expect(settings.getByText('Weak', { exact: true })).toBeVisible();
  await field.fill('2026EditedPassword');
  await expect(settings.getByText('Strong', { exact: true })).toBeVisible();
  await show.click();
  await expect(field).toHaveAttribute('type', 'text');
  await expect(field).toHaveValue('2026EditedPassword');
  await expect(value).toHaveText('weak');
  await expect(settings.getByLabel('Password touched')).toHaveText('false');
  await expect(edits).toHaveText('1');
  await hide.press('Tab');
  await expect(value).toHaveText('2026EditedPassword');
  await expect(settings.getByLabel('Password touched')).toHaveText('true');

  await settings.getByRole('button', { name: 'Write password' }).click();
  await expect(field).toHaveValue('2026ExamplePassword');
  await settings.getByRole('button', { name: 'Reset password' }).click();
  await expect(field).toHaveValue('');
  await expect(value).toHaveText('(null)');
  await expect(settings.getByText('Strong', { exact: true })).toHaveCount(0);
  await expect(edits).toHaveText('1');
  await settings.getByRole('button', { name: 'Disable password' }).click();
  await expect(field).toBeDisabled();
  await expect(hide).toBeDisabled();
  await settings.getByRole('button', { name: 'Enable password' }).click();
  await expect(field).toBeEnabled();
  await hide.click();
  await expect(field).toHaveAttribute('type', 'password');
  await expect(edits).toHaveText('1');

  const standalone = page.getByLabel('Standalone password', { exact: true });
  await expect(standalone).toHaveValue('standalone');
  await standalone.fill('Standalone edit');
  await expect(page.getByLabel('Standalone password value')).toHaveText(
    'Standalone edit',
  );
});

test('binds NInputOtp to Reactive Forms and preserves leading zeros and completion events', async ({
  page,
}) => {
  const settings = page.getByRole('form', { name: 'Code settings' });
  const group = settings.getByRole('group', { name: 'Test code' });
  const inputs = group.getByRole('textbox');
  const [first, second, third, fourth] = [0, 1, 2, 3].map((index) =>
    inputs.nth(index),
  );
  const value = settings.getByLabel('Code value');
  const completed = settings.getByLabel('Completed code');
  const completions = settings.getByLabel('Code completions');
  const edits = settings.getByLabel('Code edits');

  await expect(first).toHaveValue('0');
  await expect(second).toHaveValue('1');
  await expect(third).toHaveValue('');
  await third.press('2');
  await expect(fourth).toBeFocused();
  await fourth.press('3');
  await expect(completed).toHaveText('0123');
  await expect(value).toHaveText('01');
  await expect(settings.getByLabel('Code touched')).toHaveText('false');
  await fourth.press('Tab');
  await expect(value).toHaveText('0123');
  await expect(settings.getByLabel('Code touched')).toHaveText('true');

  await settings.getByRole('button', { name: 'Write code' }).click();
  await expect(second).toHaveValue('0');
  await expect(fourth).toHaveValue('8');
  await expect(value).toHaveText('0088');
  await expect(completions).toHaveText('1');
  await settings.getByRole('button', { name: 'Reset code' }).click();
  await expect(value).toHaveText('(null)');
  for (const digit of [first, second, third, fourth]) {
    await expect(digit).toHaveValue('');
  }
  await expect(edits).toHaveText('2');
  await expect(completions).toHaveText('1');

  await first.focus();
  await first.evaluate((box) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', '0 4-5 6');
    box.dispatchEvent(
      new ClipboardEvent('paste', {
        clipboardData,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  await expect(fourth).toBeFocused();
  await expect(completed).toHaveText('0456');
  await expect(value).toHaveText('(null)');
  await fourth.press('Tab');
  await expect(value).toHaveText('0456');
  await expect(edits).toHaveText('3');
  await expect(completions).toHaveText('2');

  await settings.getByRole('button', { name: 'Disable code' }).click();
  for (const digit of [first, second, third, fourth]) {
    await expect(digit).toBeDisabled();
  }
  await settings.getByRole('button', { name: 'Enable code' }).click();
  await expect(first).toBeEnabled();

  const standalone = page.getByRole('group', { name: 'Standalone code' });
  await expect(
    standalone.getByRole('textbox', { name: 'Digit 1' }),
  ).toHaveValue('9');
  await standalone.getByRole('textbox', { name: 'Digit 2' }).press('0');
  await expect(page.getByLabel('Standalone code value')).toHaveText('90');
  await expect(page.getByLabel('Standalone completed code')).toHaveText('90');
});

test('binds NAutoComplete text and selected objects to Reactive Forms', async ({
  page,
}) => {
  const search = page.getByRole('region', { name: 'Project search' });
  const field = search.getByRole('combobox', { name: 'Project' });
  const value = search.getByLabel('Project value');
  const edits = search.getByLabel('Project edits');

  await expect(field).toHaveValue('Alpha');
  await field.fill('Free text');
  await expect(search.getByLabel('Project query')).toHaveText('Free text');
  await expect(value).toHaveText('object: Alpha');
  await field.press('Tab');
  await expect(value).toHaveText('Free text');
  await expect(search.getByLabel('Project touched')).toHaveText('true');

  await search.getByRole('button', { name: 'Write project' }).click();
  await expect(field).toHaveValue('Beta');
  await search.getByRole('button', { name: 'Reset project' }).click();
  await expect(field).toHaveValue('');
  await expect(value).toHaveText('(null)');
  await expect(edits).toHaveText('1');
  await expect(search.getByLabel('Project query')).toHaveText('Free text');
  await expect(search.getByLabel('Project selected')).toHaveText('');

  await field.fill('gam');
  await page.getByRole('listbox', { name: 'Project', exact: true }).getByRole('option', { name: 'Gamma' }).click();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('Gamma');
  await expect(search.getByLabel('Project selected')).toHaveText(
    'object: Gamma',
  );
  await expect(search.getByLabel('Project touched')).toHaveText('false');
  await expect(value).toHaveText('(null)');
  await field.press('Tab');
  await expect(value).toHaveText('object: Gamma');

  await page.mouse.move(0, 0);
  await field.fill('be');
  await expect(page.getByRole('listbox', { name: 'Project', exact: true }).getByRole('option', { selected: true })).toHaveText('Alpha');
  await field.press('ArrowDown');
  await field.press('Enter');
  await expect(field).toHaveValue('Beta');
  await field.press('Tab');
  await expect(value).toHaveText('object: Beta');
  await expect(edits).toHaveText('5');

  await field.focus();
  await expect(page.getByRole('listbox', { name: 'Project', exact: true }).getByRole('option')).toHaveCount(3);
  await search
    .getByRole('button', { name: 'Disable project' })
    .dispatchEvent('click');
  await expect(field).toBeDisabled();
  await expect(page.getByRole('listbox', { name: 'Project', exact: true }).getByRole('option')).toHaveCount(0);
  await search.getByRole('button', { name: 'Enable project' }).click();
  await expect(field).toBeEnabled();

  const standalone = page.getByRole('region', { name: 'Standalone search' });
  const standaloneField = standalone.getByRole('combobox', { name: 'Standalone project' });
  await standaloneField.fill('alpha');
  await expect(standalone.getByLabel('Standalone project value')).toHaveText(
    'alpha',
  );
  await standaloneField.press('Enter');
  await expect(standalone.getByLabel('Standalone project value')).toHaveText(
    'object: Alpha',
  );
  await expect(standalone.getByLabel('Standalone project query')).toHaveText(
    'alpha',
  );
});

test('exposes NAutoComplete suggestions and the active option to assistive technology', async ({ page }) => {
  const search = page.getByRole('region', { name: 'Project search' });
  const input = search.getByRole('combobox', { name: 'Project' });
  const popup = page.getByRole('listbox', { name: 'Project', exact: true });

  await expect(input).toHaveAttribute('aria-autocomplete', 'list');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).not.toHaveAttribute('aria-activedescendant');
  await search.locator('label').filter({ hasText: 'Project' }).click();
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await expect(popup).toBeVisible();
  await expect(input).toHaveAttribute('aria-controls', (await popup.getAttribute('id'))!);
  const alpha = popup.getByRole('option', { name: 'Alpha' });
  const beta = popup.getByRole('option', { name: 'Beta' });
  const gamma = popup.getByRole('option', { name: 'Gamma' });
  await expect(input).toHaveAttribute('aria-activedescendant', (await alpha.getAttribute('id'))!);
  await expect(alpha).toHaveAttribute('aria-selected', 'true');

  await input.press('ArrowDown');
  await expect(input).toBeFocused();
  await expect(alpha).toHaveAttribute('aria-selected', 'false');
  await expect(beta).toHaveAttribute('aria-selected', 'true');
  await expect(input).toHaveAttribute('aria-activedescendant', (await beta.getAttribute('id'))!);
  await input.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  await expect(popup).toBeVisible();
  await expect(search.getByLabel('Project selected')).toHaveText('');

  await input.press('Escape');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).not.toHaveAttribute('aria-controls');
  await expect(input).not.toHaveAttribute('aria-activedescendant');
  await input.press('ArrowUp');
  await expect(gamma).toHaveAttribute('aria-selected', 'true');
  await expect(input).toHaveAttribute('aria-activedescendant', (await gamma.getAttribute('id'))!);

  await search.getByRole('button', { name: 'Limit suggestions' }).dispatchEvent('click');
  await expect(alpha).toHaveAttribute('aria-selected', 'true');
  await expect(input).toHaveAttribute('aria-activedescendant', (await alpha.getAttribute('id'))!);
  await search.getByRole('button', { name: 'Clear suggestions' }).dispatchEvent('click');
  await expect(popup).toHaveCount(0);
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).not.toHaveAttribute('aria-activedescendant');
  await input.press('Escape');
  await search.getByRole('button', { name: 'Limit suggestions' }).dispatchEvent('click');
  await expect(popup).toHaveCount(0);
  await input.press('ArrowDown');
  await expect(alpha).toHaveAttribute('aria-selected', 'true');
});

test('dismisses autocomplete suggestions before closing the enclosing dialog', async ({ page }) => {
  await page.getByRole('button', { name: 'Open dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Test dialog' });
  const input = dialog.getByRole('combobox', { name: 'Overlay project' });
  await input.focus();
  await expect(page.getByRole('listbox', { name: 'Overlay project' })).toBeVisible();
  await input.press('Escape');
  await expect(page.getByRole('listbox', { name: 'Overlay project' })).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(input).toBeFocused();
  await input.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('binds NListbox single and multiple selections to Reactive Forms', async ({
  page,
}) => {
  const single = page.getByRole('region', { name: 'Priority choices' });
  const priorityList = single.getByRole('listbox', { name: 'Priority' });
  const low = priorityList.getByRole('option', { name: 'Low', exact: true });
  const high = priorityList.getByRole('option', { name: 'High', exact: true });
  const value = single.getByLabel('Priority value');
  const edits = single.getByLabel('Priority edits');

  await expect(low).toHaveAttribute('aria-selected', 'true');
  await priorityList.press('ArrowDown');
  await priorityList.press('Space');
  await expect(value).toHaveText('object: High');
  await expect(single.getByLabel('Priority selected')).toHaveText(
    'object: High',
  );
  await high.click();
  await expect(value).toHaveText('(null)');
  await expect(high).toHaveAttribute('aria-selected', 'false');
  await single.getByRole('button', { name: 'Write priority' }).click();
  await expect(low).toHaveAttribute('aria-selected', 'true');
  await single.getByRole('button', { name: 'Reset priority' }).click();
  await expect(low).toHaveAttribute('aria-selected', 'false');
  await expect(edits).toHaveText('2');
  await single.getByRole('button', { name: 'Disable priority' }).click();
  await expect(priorityList).toBeDisabled();
  await expect(priorityList).toHaveAttribute('tabindex', '-1');
  await priorityList.press('Space');
  await expect(value).toHaveText('(null)');
  await single.getByRole('button', { name: 'Enable priority' }).click();
  await expect(priorityList).toBeEnabled();

  const multiple = page.getByRole('region', { name: 'Color choices' });
  const colorList = multiple.getByRole('listbox', { name: 'Colors' });
  const red = colorList.getByRole('option', { name: 'Red', exact: true });
  const blue = colorList.getByRole('option', { name: 'Blue', exact: true });
  const colors = multiple.getByLabel('Color selection', { exact: true });
  await expect(red).toHaveAttribute('aria-selected', 'true');
  await colorList.press('ArrowDown');
  await colorList.press('Space');
  await expect(blue).toHaveAttribute('aria-selected', 'true');
  await red.click();
  await expect(colorList).toBeFocused();
  await expect(colors).toHaveText('Red');
  await expect(multiple.getByLabel('Color selection touched')).toHaveText(
    'false',
  );
  await colorList.press('Tab');
  await expect(multiple.getByRole('button', { name: 'Write colors' })).toBeFocused();
  await expect(colors).toHaveText('Blue');
  await multiple.getByRole('button', { name: 'Write colors' }).click();
  await expect(red).toHaveAttribute('aria-selected', 'true');
  await multiple.getByRole('button', { name: 'Reset colors' }).click();
  await expect(colors).toHaveText('(null)');
  await expect(red).toHaveAttribute('aria-selected', 'false');
  await expect(blue).toHaveAttribute('aria-selected', 'false');

  const standalone = page.getByRole('region', { name: 'Standalone choices' });
  await standalone.getByRole('option', { name: 'Blue' }).click();
  await expect(standalone.getByLabel('Standalone choice value')).toHaveText(
    'Blue',
  );
  await expect(standalone.getByLabel('Standalone choice selected')).toHaveText(
    'Blue',
  );
});

test('keeps the NListbox active option distinct from selection in both modes', async ({ page }) => {
  const priority = page.getByRole('listbox', { name: 'Priority' });
  const low = priority.getByRole('option', { name: 'Low' });
  const high = priority.getByRole('option', { name: 'High' });
  const active = 'aria-activedescendant';
  await expect(priority).not.toHaveAttribute('aria-multiselectable');
  await priority.focus();
  await expect(priority).toHaveAttribute(active, (await low.getAttribute('id'))!);
  await page.keyboard.press('ArrowDown');
  await expect(priority).toBeFocused();
  await expect(priority).toHaveAttribute(active, (await high.getAttribute('id'))!);
  await expect(low).toHaveAttribute('aria-selected', 'true');
  await expect(high).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByLabel('Priority edits')).toHaveText('0');
  await page.keyboard.press('Enter');
  await expect(high).toHaveAttribute('aria-selected', 'true');
  await expect(low).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByLabel('Priority value')).toHaveText('object: High');

  const group = page.getByRole('region', { name: 'Color choices' });
  const colors = group.getByRole('listbox', { name: 'Colors' });
  const red = colors.getByRole('option', { name: 'Red' });
  const blue = colors.getByRole('option', { name: 'Blue' });
  const green = colors.getByRole('option', { name: 'Green' });
  const white = colors.getByRole('option', { name: 'White' });
  await expect(colors).toHaveAttribute('aria-multiselectable', 'true');
  await colors.press('End');
  await expect(colors).toHaveAttribute(active, (await white.getAttribute('id'))!);
  await page.keyboard.press('Home');
  await expect(colors).toHaveAttribute(active, (await red.getAttribute('id'))!);
  await page.keyboard.type('gre');
  await expect(colors).toHaveAttribute(active, (await green.getAttribute('id'))!);
  await expect(red).toHaveAttribute('aria-selected', 'true');
  await expect(green).toHaveAttribute('aria-selected', 'false');
  await page.keyboard.press('Space');
  await expect(green).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowDown');
  await expect(colors).toHaveAttribute(active, (await blue.getAttribute('id'))!);
  await expect(group.getByLabel('Color selection', { exact: true })).toHaveText('Red');
  await expect(group.getByLabel('Color selection touched')).toHaveText('false');

  await group.getByRole('button', { name: 'Limit colors' }).dispatchEvent('click');
  await expect(colors).toBeFocused();
  await expect(colors).toHaveAttribute(active, (await red.getAttribute('id'))!);
  await group.getByRole('button', { name: 'Clear color options' }).dispatchEvent('click');
  await expect(colors).toBeFocused();
  await expect(colors.getByRole('option')).toHaveCount(0);
  await expect(colors).not.toHaveAttribute(active);
  await page.keyboard.press('Tab');
  await expect(group.getByRole('button', { name: 'Write colors' })).toBeFocused();
  await expect(group.getByLabel('Color selection', { exact: true })).toHaveText('Red, Green');
  await expect(group.getByLabel('Color selection touched')).toHaveText('true');
});

test('binds NSlider to Reactive Forms and preserves numeric valueChange', async ({
  page,
}) => {
  const settings = page.getByRole('region', { name: 'Slider settings' });
  const slider = settings.getByRole('slider', { name: 'Temperature' });
  const value = settings.getByLabel('Temperature value');
  const edits = settings.getByLabel('Temperature edits');

  await expect(slider).toHaveValue('0.25');
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('0.3');
  await expect(value).toHaveText('0.25');
  await expect(edits).toHaveText('1');
  await expect(settings.getByLabel('Temperature touched')).toHaveText('false');
  await slider.press('Tab');
  await expect(value).toHaveText('0.3');
  await expect(settings.getByLabel('Temperature touched')).toHaveText('true');

  await settings.getByRole('button', { name: 'Write temperature' }).click();
  await expect(slider).toHaveValue('0.35');
  await expect(settings.locator('.n-slider__value')).toHaveText('0.35');
  await expect(value).toHaveText('0.325');
  await settings.getByRole('button', { name: 'Write out of range' }).click();
  await expect(slider).toHaveValue('0.35');
  await expect(value).toHaveText('9');
  await settings.getByRole('button', { name: 'Reset temperature' }).click();
  await expect(slider).toHaveValue('0.2');
  await expect(settings.locator('.n-slider__value')).toHaveText('0.2');
  await expect(value).toHaveText('(null)');
  await expect(edits).toHaveText('1');
  await settings.getByRole('button', { name: 'Disable temperature' }).click();
  await expect(slider).toBeDisabled();
  await settings.getByRole('button', { name: 'Enable temperature' }).click();
  await expect(slider).toBeEnabled();

  const standalone = page.getByRole('slider', { name: 'Standalone slider' });
  await expect(standalone).toHaveValue('10');
  await standalone.press('ArrowRight');
  await expect(page.getByLabel('Standalone slider value')).toHaveText('11');
});

/** Checks which star is pressed; a rating of 0 presses none. */
async function expectRating(rating: Locator, value: number) {
  await expect(rating.getByRole('button', { pressed: true })).toHaveCount(
    value ? 1 : 0,
  );
  if (value) {
    await expect(
      rating.getByRole('button', { name: `${value} / 5`, exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
  }
}

test('binds NRating to Reactive Forms and preserves rating toggles and read-only state', async ({
  page,
}) => {
  const settings = page.getByRole('form', { name: 'Rating settings' });
  const score = settings.getByRole('group', { name: 'Review score' });
  const third = settings.getByRole('button', { name: '3 / 5', exact: true });
  const fourth = settings.getByRole('button', { name: '4 / 5', exact: true });
  const fifth = settings.getByRole('button', { name: '5 / 5', exact: true });
  const value = settings.getByLabel('Review value');
  const edits = settings.getByLabel('Review edits');

  await expectRating(score, 2);
  await fourth.press('Space');
  await expectRating(score, 4);
  await expect(value).toHaveText('2');
  await fourth.press('Tab');
  await expect(fifth).toBeFocused();
  await expect(settings.getByLabel('Review touched')).toHaveText('false');
  await fifth.press('Tab');
  await expect(value).toHaveText('4');
  await expect(settings.getByLabel('Review touched')).toHaveText('true');

  await settings.getByRole('button', { name: 'Write rating' }).click();
  await expectRating(score, 3);
  await expect(settings.locator('.n-rating__value')).toHaveText('3 / 5');
  await expect(edits).toHaveText('1');
  await third.click();
  await expectRating(score, 0);
  await third.press('Tab');
  await fifth.press('Tab');
  await expect(value).toHaveText('0');
  await settings.getByRole('button', { name: 'Reset rating' }).click();
  await expect(value).toHaveText('(null)');
  await expectRating(score, 0);
  await expect(edits).toHaveText('2');

  await settings.getByRole('button', { name: 'Disable rating' }).click();
  await expect(third).toBeDisabled();
  await settings.getByRole('button', { name: 'Enable rating' }).click();
  await expect(third).toBeEnabled();
  await settings
    .getByRole('button', { name: 'Toggle read-only rating' })
    .click();
  await expect(third).toHaveCount(0);
  await settings.getByRole('button', { name: 'Write rating' }).click();
  await expect(
    settings.getByRole('img', { name: 'Review score: 3 / 5' }),
  ).toBeVisible();
  await expect(edits).toHaveText('2');

  const standalone = page.getByRole('region', { name: 'Standalone review' });
  await expectRating(standalone.getByRole('group'), 3);
  await standalone.getByRole('button', { name: '3 / 5', exact: true }).click();
  await expect(standalone.getByLabel('Standalone rating value')).toHaveText(
    '0',
  );
});

test('binds NColorPicker hex edits and swatches to Reactive Forms', async ({
  page,
}) => {
  const settings = page.getByRole('region', { name: 'Accent settings' });
  const hex = settings.getByRole('textbox', { name: 'Hex color' });
  const red = settings.getByRole('button', { name: '#EA4335' });
  const value = settings.getByLabel('Accent value');
  const edits = settings.getByLabel('Accent edits');
  const changes = settings.getByLabel('Accent changes');

  await expect(hex).toHaveValue('34A853');
  await expect(
    settings.getByRole('button', { name: '#34A853' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await hex.fill('12ZABC');
  await expect(hex).toHaveValue('12ABC');
  await expect(settings.getByLabel('Color from change')).toHaveText('12ABC');
  await red.press('Space');
  await expect(hex).toHaveValue('EA4335');
  await expect(red).toHaveAttribute('aria-pressed', 'true');
  await expect(settings.getByLabel('Color from change')).toHaveText('EA4335');
  await expect(value).toHaveText('34A853');
  await expect(settings.getByLabel('Accent touched')).toHaveText('false');
  await expect(changes).toHaveText('2');
  await hex.focus();
  await hex.press('Tab');
  await expect(value).toHaveText('EA4335');
  await expect(settings.getByLabel('Accent touched')).toHaveText('true');

  await settings.getByRole('button', { name: 'Write accent' }).click();
  await expect(hex).toHaveValue('4285f4');
  await expect(
    settings.getByRole('button', { name: '#4285F4' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(value).toHaveText('#4285f4');
  await settings.getByRole('button', { name: 'Reset accent' }).click();
  await expect(hex).toHaveValue('');
  await expect(value).toHaveText('(null)');
  await expect(settings.getByRole('button', { pressed: true })).toHaveCount(0);
  await expect(edits).toHaveText('2');
  await expect(changes).toHaveText('2');
  await settings.getByRole('button', { name: 'Disable accent' }).click();
  await expect(hex).toBeDisabled();
  await expect(red).toBeDisabled();
  await settings.getByRole('button', { name: 'Enable accent' }).click();
  await expect(hex).toBeEnabled();

  const standalone = page.getByRole('region', { name: 'Standalone accent' });
  await expect(standalone.getByRole('textbox')).toHaveValue('7B5CF6');
  await standalone.getByRole('button', { name: '#EA4335' }).click();
  await expect(standalone.getByLabel('Standalone color value')).toHaveText(
    'EA4335',
  );
  await expect(standalone.getByLabel('Standalone color change')).toHaveText(
    'EA4335',
  );
});

test('binds NKnob drag and keyboard edits to Reactive Forms', async ({
  page,
}) => {
  const settings = page.getByRole('form', { name: 'Gain settings' });
  const knob = settings.getByRole('slider', { name: 'Gain' });
  const value = settings.getByLabel('Gain value');
  const edits = settings.getByLabel('Gain edits');

  await expect(knob).toHaveAttribute('aria-valuenow', '30');
  await knob.scrollIntoViewIfNeeded();
  const box = await knob.boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 20);
  await page.mouse.up();
  await expect(knob).toBeFocused();
  await expect(knob).toHaveAttribute('aria-valuenow', '40');
  await expect(settings.getByLabel('Gain from change')).toHaveText('40');
  await knob.press('ArrowRight');
  await expect(knob).toHaveAttribute('aria-valuenow', '41');
  await expect(value).toHaveText('30');
  await expect(settings.getByLabel('Gain touched')).toHaveText('false');
  await knob.press('Tab');
  await expect(value).toHaveText('41');
  await expect(settings.getByLabel('Gain touched')).toHaveText('true');

  await settings.getByRole('button', { name: 'Write gain' }).click();
  await expect(knob).toHaveAttribute('aria-valuenow', '80');
  await expect(value).toHaveText('99');
  await settings.getByRole('button', { name: 'Reset gain' }).click();
  await expect(knob).toHaveAttribute('aria-valuenow', '10');
  await expect(value).toHaveText('(null)');
  await expect(edits).toHaveText('2');

  await knob.scrollIntoViewIfNeeded();
  const resetBox = await knob.boundingBox();
  expect(resetBox).not.toBeNull();
  const resetX = resetBox!.x + resetBox!.width / 2;
  const resetY = resetBox!.y + resetBox!.height / 2;
  await page.mouse.move(resetX, resetY);
  await page.mouse.down();
  await settings
    .getByRole('button', { name: 'Disable gain' })
    .dispatchEvent('click');
  await expect(knob).toHaveAttribute('aria-disabled', 'true');
  await expect(knob).toHaveAttribute('tabindex', '-1');
  await page.mouse.move(resetX, resetY - 20);
  await settings
    .getByRole('button', { name: 'Enable gain' })
    .dispatchEvent('click');
  await page.mouse.move(resetX, resetY - 30);
  await page.mouse.up();
  await expect(knob).not.toHaveAttribute('aria-disabled');
  await expect(knob).toHaveAttribute('aria-valuenow', '10');
  await expect(edits).toHaveText('2');

  const standalone = page.getByRole('slider', { name: 'Standalone gain' });
  await expect(standalone).toHaveAttribute('aria-valuenow', '15');
  await standalone.press('ArrowLeft');
  await expect(page.getByLabel('Standalone gain value')).toHaveText('14');
  await expect(page.getByLabel('Standalone gain change')).toHaveText('14');
});

test('binds NToggleButton to Reactive Forms and preserves change and standalone binding', async ({
  page,
}) => {
  const settings = page.getByRole('region', { name: 'Live mode settings' });
  const live = settings.getByRole('button', { name: 'Live', exact: true });
  const paused = settings.getByRole('button', { name: 'Paused', exact: true });
  const value = settings.getByLabel('Live mode value');
  const edits = settings.getByLabel('Live mode edits');

  await expect(live).toHaveAttribute('aria-pressed', 'true');
  await expect(live.locator('n-icon')).toHaveAttribute(
    'data-icon-name',
    'play',
  );
  await live.press('Space');
  await expect(paused).toHaveAttribute('aria-pressed', 'false');
  await expect(paused.locator('n-icon')).toHaveAttribute(
    'data-icon-name',
    'pause-circle',
  );
  await expect(settings.getByLabel('Live mode change')).toHaveText('false');
  await expect(edits).toHaveText('1');
  await expect(value).toHaveText('true');
  await expect(settings.getByLabel('Live mode touched')).toHaveText('false');
  await paused.press('Tab');
  await expect(value).toHaveText('false');
  await expect(settings.getByLabel('Live mode touched')).toHaveText('true');

  await settings.getByRole('button', { name: 'Write live mode' }).click();
  await expect(live).toHaveAttribute('aria-pressed', 'true');
  await settings.getByRole('button', { name: 'Reset live mode' }).click();
  await expect(paused).toHaveAttribute('aria-pressed', 'false');
  await expect(value).toHaveText('(null)');
  await expect(edits).toHaveText('1');
  await settings.getByRole('button', { name: 'Disable live mode' }).click();
  await expect(paused).toBeDisabled();
  await settings.getByRole('button', { name: 'Enable live mode' }).click();
  await expect(paused).toBeEnabled();

  const standalone = page.getByRole('region', { name: 'Standalone toggle' });
  await standalone.getByRole('button', { name: 'Active', exact: true }).click();
  await expect(standalone.getByLabel('Standalone toggle value')).toHaveText(
    'false',
  );
  await expect(standalone.getByLabel('Standalone toggle change')).toHaveText(
    'false',
  );
});

test('binds NSelectButton single and multiple selections to Reactive Forms', async ({
  page,
}) => {
  const single = page.getByRole('region', { name: 'View modes' });
  const grid = single.getByRole('button', { name: 'Grid', exact: true });
  const list = single.getByRole('button', { name: 'List', exact: true });
  const mode = single.getByLabel('View mode value');
  const edits = single.getByLabel('View mode edits');
  await expect(grid).toHaveAttribute('aria-pressed', 'true');
  await list.press('Space');
  await expect(mode).toHaveText('List');
  await expect(single.getByLabel('View mode select')).toHaveText('List');
  await list.click();
  await expect(mode).toHaveText('(null)');
  await expect(list).toHaveAttribute('aria-pressed', 'false');
  await single.getByRole('button', { name: 'Write view mode' }).click();
  await expect(grid).toHaveAttribute('aria-pressed', 'true');
  await single.getByRole('button', { name: 'Disable view mode' }).click();
  await expect(grid).toBeDisabled();
  await expect(list).toBeDisabled();
  await single.getByRole('button', { name: 'Enable view mode' }).click();
  await expect(grid).toBeEnabled();
  await single.getByRole('button', { name: 'Reset view mode' }).click();
  await expect(grid).toHaveAttribute('aria-pressed', 'false');
  await expect(edits).toHaveText('2');

  const multi = page.getByRole('region', { name: 'Enabled filters' });
  const recent = multi.getByRole('button', { name: 'Recent', exact: true });
  const archived = multi.getByRole('button', { name: 'Archived', exact: true });
  const filters = multi.getByLabel('Filters value');
  await archived.press('Space');
  await expect(archived).toHaveAttribute('aria-pressed', 'true');
  await recent.click();
  await recent.press('Tab');
  await expect(archived).toBeFocused();
  await expect(filters).toHaveText('Recent');
  await expect(multi.getByLabel('Filters touched')).toHaveText('false');
  await archived.press('Tab');
  await expect(filters).toHaveText('Archived');
  await expect(multi.getByLabel('Filters touched')).toHaveText('true');
  await multi.getByRole('button', { name: 'Write filters' }).click();
  await expect(recent).toHaveAttribute('aria-pressed', 'true');
  await expect(archived).toHaveAttribute('aria-pressed', 'true');
  await multi.getByRole('button', { name: 'Reset filters' }).click();
  await expect(filters).toHaveText('(null)');
  await expect(recent).toHaveAttribute('aria-pressed', 'false');
  await expect(archived).toHaveAttribute('aria-pressed', 'false');
  await expect(multi.getByLabel('Filters edits')).toHaveText('2');

  const standalone = page.getByRole('region', {
    name: 'Standalone choice',
    exact: true,
  });
  await standalone
    .getByRole('button', { name: 'Archived', exact: true })
    .click();
  await expect(standalone.getByLabel('Standalone choice value')).toHaveText(
    'Archived',
  );
  await expect(standalone.getByLabel('Standalone choice event')).toHaveText(
    'Archived',
  );
});

test('binds NInputMaskDirective to Reactive Forms with formatted user values', async ({
  page,
}) => {
  const settings = page.getByRole('form', { name: 'Masked entry' });
  const field = settings.getByRole('textbox', { name: 'Invite code' });
  const value = settings.getByLabel('Mask value');

  await expect(field).toHaveValue('123-456');
  await expect(value).toHaveText('123456');
  await field.fill('012345');
  await expect(field).toHaveValue('012-345');
  await expect(value).toHaveText('123456');
  await field.press('Tab');
  await expect(value).toHaveText('012-345');
  await expect(settings.getByLabel('Mask touched')).toHaveText('true');
  await settings.getByRole('button', { name: 'Write invite code' }).click();
  await expect(field).toHaveValue('654-321');
  await expect(value).toHaveText('654321');
  await settings.getByRole('button', { name: 'Reset invite code' }).click();
  await expect(field).toHaveValue('');
  await expect(value).toHaveText('(null)');
  await settings.getByRole('button', { name: 'Disable invite code' }).click();
  await expect(field).toBeDisabled();
  await settings.getByRole('button', { name: 'Enable invite code' }).click();
  await expect(field).toBeEnabled();

  const unmasked = page.getByRole('textbox', { name: 'Empty mask' });
  await unmasked.fill('A b-1');
  await expect(unmasked).toHaveValue('A b-1');
  await expect(page.getByLabel('Empty mask value')).toHaveText('A b-1');
  const standalone = page.getByRole('textbox', { name: 'Standalone mask' });
  await standalone.fill('AB42');
  await expect(standalone).toHaveValue('AB-42');
});

test('binds NPromptInput to Reactive Forms and preserves submit and clear actions', async ({
  page,
}) => {
  const settings = page.getByRole('region', { name: 'Prompt settings' });
  const field = settings.getByRole('textbox', { name: 'Test prompt' });
  const send = settings.getByRole('button', { name: 'Send', exact: true });
  const value = settings.getByLabel('Prompt value');
  const edits = settings.getByLabel('Prompt edits');
  const write = settings.getByRole('button', { name: 'Write prompt' });

  await expect(field).toHaveValue('Initial');
  await field.fill('  Draft  ');
  await expect(settings.locator('.n-prompt-input__counter')).toHaveText(
    '9 / 40',
  );
  await field.press('Control+Enter');
  await expect(settings.getByLabel('Prompt submissions')).toHaveText('1');
  expect(await settings.getByLabel('Submitted prompt').textContent()).toBe(
    '  Draft  ',
  );
  await send.click();
  await expect(settings.getByLabel('Prompt submissions')).toHaveText('2');
  await expect(value).toHaveText('Initial');
  await expect(settings.getByLabel('Prompt touched')).toHaveText('false');

  await settings.getByRole('button', { name: 'Clear' }).click();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('');
  await expect(settings.getByLabel('Prompt clears')).toHaveText('1');
  await expect(edits).toHaveText('2');
  await expect(send).toBeDisabled();
  await expect(value).toHaveText('Initial');
  await write.focus();
  await expect(value).toHaveText('');
  await expect(settings.getByLabel('Prompt touched')).toHaveText('true');

  await write.click();
  await expect(field).toHaveValue('From form');
  await settings.getByRole('button', { name: 'Disable prompt' }).click();
  await expect(field).toBeDisabled();
  await expect(send).toBeDisabled();
  await expect(settings.getByRole('button', { name: 'Clear' })).toBeDisabled();
  await settings.getByRole('button', { name: 'Enable prompt' }).click();
  await expect(field).toBeEnabled();
  await expect(send).toBeEnabled();
  await settings.getByRole('button', { name: 'Reset prompt' }).click();
  await expect(field).toHaveValue('');
  await expect(value).toHaveText('(null)');
  await expect(edits).toHaveText('2');
  await expect(settings.getByLabel('Prompt clears')).toHaveText('1');
  await expect(settings.getByLabel('Prompt submissions')).toHaveText('2');

  const standalone = page.getByRole('region', { name: 'Standalone composer' });
  const standaloneField = standalone.getByRole('textbox', {
    name: 'Standalone prompt',
  });
  await expect(standaloneField).toHaveValue('Standalone');
  await standaloneField.fill('Standalone edit');
  await expect(standalone.getByLabel('Standalone prompt value')).toHaveText(
    'Standalone edit',
  );
  await standalone.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(standalone.getByLabel('Standalone submitted prompt')).toHaveText(
    'Standalone edit',
  );
});

test('binds NDropzone accepted browser files to Reactive Forms and preserves rejections', async ({
  page,
}) => {
  const settings = page.getByRole('region', { name: 'File form field' });
  const zone = settings.locator('n-dropzone');
  const picker = zone.locator('input[type=file]');
  const value = settings.getByLabel('File form value');
  const edits = settings.getByLabel('File edits');
  const accepted = settings.getByLabel('Accepted files');
  const rejected = settings.getByLabel('Rejected file reasons');

  await expect(zone.getByText(/preset\.png/)).toBeVisible();
  await expect(value).toHaveText('preset.png');
  await picker.setInputFiles({
    name: 'picked.png',
    mimeType: 'image/png',
    buffer: Buffer.from('pixels'),
  });
  await expect(value).toHaveText('picked.png');
  await expect(accepted).toHaveText('picked.png');
  await expect(settings.getByLabel('Browser files')).toHaveText('true');
  await expect(settings.getByLabel('File touched')).toHaveText('true');
  await expect(picker).toHaveValue('');

  await picker.setInputFiles([
    { name: 'wrong.txt', mimeType: 'text/plain', buffer: Buffer.from('text') },
    { name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(17) },
  ]);
  await expect(rejected).toHaveText('invalid-type, max-size');
  await expect(value).toHaveText('picked.png');
  await expect(edits).toHaveText('1');

  await zone.locator('section').evaluate((target) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(
      new File(['pixels'], 'dropped.png', { type: 'image/png' }),
    );
    target.dispatchEvent(
      new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }),
    );
  });
  await expect(value).toHaveText('dropped.png');
  await expect(accepted).toHaveText('dropped.png');
  await expect(settings.getByLabel('Browser files')).toHaveText('true');
  await expect(edits).toHaveText('2');

  await settings.getByRole('button', { name: 'Write files' }).click();
  await expect(zone.getByText(/preset\.png/)).toBeVisible();
  await expect(picker).toHaveValue('');
  await settings.getByRole('button', { name: 'Reset files' }).click();
  await expect(value).toHaveText('(null)');
  await expect(
    zone.getByText('Drop files here', { exact: true }),
  ).toBeVisible();
  await expect(accepted).toHaveText('dropped.png');
  await expect(edits).toHaveText('2');
  await settings.getByRole('button', { name: 'Disable files' }).click();
  await expect(picker).toBeDisabled();
  await expect(
    zone.locator('n-button').getByRole('button', { name: 'Browse files' }),
  ).toBeDisabled();
  await zone.locator('section').evaluate((target) => {
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(
      new File(['pixels'], 'disabled.png', { type: 'image/png' }),
    );
    target.dispatchEvent(
      new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }),
    );
  });
  await expect(rejected).toHaveText('disabled');
  await expect(value).toHaveText('(null)');
  await settings.getByRole('button', { name: 'Enable files' }).click();
  await expect(picker).toBeEnabled();

  const standalone = page.getByRole('region', {
    name: 'Standalone file field',
  });
  await standalone.locator('input[type=file]').setInputFiles({
    name: 'standalone.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('text'),
  });
  await expect(standalone.getByLabel('Standalone file value')).toHaveText(
    'standalone.txt',
  );
  await expect(standalone.getByLabel('Standalone files selected')).toHaveText(
    'standalone.txt',
  );
});

test('binds both NPickList arrays to Reactive Forms for transfers and CDK reordering', async ({
  page,
}) => {
  const settings = page.getByRole('form', { name: 'Pipeline settings' });
  const target = settings.locator('.nn-pl-list').nth(1);
  const sourceValue = settings.getByLabel('Source form value');
  const targetValue = settings.getByLabel('Target form value');
  const edits = settings.getByLabel('Queue edits');
  const write = settings.getByRole('button', { name: 'Write queue' });
  const bravo = settings.getByRole('button', { name: 'Bravo', exact: true });

  await expect(sourceValue).toHaveText('Alpha, Bravo, Charlie');
  await expect(targetValue).toHaveText('Delta');
  await bravo.press('Space');
  await expect(bravo).toHaveAttribute('aria-pressed', 'true');
  await expect(settings.getByLabel('Initial source changed')).toHaveText(
    'false',
  );
  await expect(edits).toHaveText('0');
  await settings
    .getByRole('button', { name: 'Move selected to target' })
    .click();
  await expect(target.getByRole('button')).toHaveText(['Delta', 'Bravo']);
  await expect(settings.getByLabel('Source change value')).toHaveText(
    'Alpha, Charlie',
  );
  await expect(settings.getByLabel('Target change value')).toHaveText(
    'Delta, Bravo',
  );
  await expect(targetValue).toHaveText('Delta');
  await expect(settings.getByLabel('Queue touched')).toHaveText('false');
  await write.focus();
  await expect(sourceValue).toHaveText('Alpha, Charlie');
  await expect(targetValue).toHaveText('Delta, Bravo');
  await expect(settings.getByLabel('Queue touched')).toHaveText('true');

  const delta = target.getByRole('button', { name: 'Delta', exact: true });
  await target.scrollIntoViewIfNeeded();
  const first = await delta.boundingBox();
  const last = await target
    .getByRole('button', { name: 'Bravo', exact: true })
    .boundingBox();
  expect(first).not.toBeNull();
  expect(last).not.toBeNull();
  await page.mouse.move(
    first!.x + first!.width / 2,
    first!.y + first!.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    last!.x + last!.width / 2,
    last!.y + last!.height * 0.8,
    { steps: 12 },
  );
  await page.mouse.up();
  await expect(target.getByRole('button')).toHaveText(['Bravo', 'Delta']);
  await write.focus();
  await expect(targetValue).toHaveText('Bravo, Delta');
  await expect(edits).toHaveText('2');

  await write.click();
  await expect(sourceValue).toHaveText('New source');
  await expect(target.getByRole('button')).toHaveText(['New target']);
  await settings.getByRole('button', { name: 'Disable queue' }).click();
  await expect(target.getByRole('button')).toBeDisabled();
  await expect(
    settings.getByRole('button', { name: 'Move all to source' }),
  ).toBeDisabled();
  await settings.getByRole('button', { name: 'Enable queue' }).click();
  await expect(target.getByRole('button')).toBeEnabled();
  await settings.getByRole('button', { name: 'Reset queue' }).click();
  await expect(sourceValue).toHaveText('(null)');
  await expect(target.getByRole('button')).toHaveCount(0);
  await expect(edits).toHaveText('2');

  const standalone = page.getByRole('region', { name: 'Standalone queue' });
  await standalone.getByRole('button', { name: 'Move all to target' }).click();
  await expect(standalone.getByLabel('Standalone source value')).toHaveText('');
  await expect(standalone.getByLabel('Standalone target value')).toHaveText(
    'Standalone item',
  );
});

test('binds NImageCompare pointer and keyboard edits to Reactive Forms', async ({ page }) => {
  const group = page.getByRole('region', { name: 'Image comparison field' });
  const slider = group.getByRole('slider');
  const value = group.getByLabel('Comparison form value');
  const edits = group.getByLabel('Comparison edits');
  const set = group.getByRole('button', { name: 'Set comparison', exact: true });

  await expect(slider).toHaveAttribute('aria-valuenow', '26');
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '28');
  await expect(value).toHaveText('26');
  await expect(edits).toHaveText('1');
  await expect(group.getByLabel('Comparison touched')).toHaveText('false');
  await set.focus();
  await expect(value).toHaveText('28');
  await expect(group.getByLabel('Comparison touched')).toHaveText('true');

  await set.click();
  await expect(slider).toHaveAttribute('aria-valuenow', '72');
  await expect(edits).toHaveText('1');
  await slider.scrollIntoViewIfNeeded();
  const bounds = (await slider.boundingBox())!;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(bounds.x + bounds.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width / 4, y, { steps: 5 });
  await page.mouse.up();
  await expect(slider).toBeFocused();
  await expect(value).toHaveText('72');
  const percentage = Number(await slider.getAttribute('aria-valuenow'));
  expect(percentage).toBeCloseTo(25, 0);
  await set.focus();
  await expect(value).toHaveText(String(percentage));

  const editCount = await edits.textContent();
  await group.getByRole('button', { name: 'Reset comparison' }).click();
  await expect(slider).toHaveAttribute('aria-valuenow', '50');
  await expect(value).toHaveText('empty');
  await expect(edits).toHaveText(editCount!);

  const toggleLock = group.getByRole('button', { name: 'Toggle comparison lock' });
  await toggleLock.click();
  await group.getByRole('button', { name: 'Disable comparison' }).click();
  await toggleLock.click();
  await expect(slider).toBeDisabled();
  await expect(slider).toHaveAttribute('tabindex', '-1');
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '50');
  await toggleLock.click();
  await group.getByRole('button', { name: 'Enable comparison' }).click();
  await expect(slider).toBeDisabled();
  await toggleLock.click();
  await expect(slider).toBeEnabled();

  const standalone = page.getByRole('region', { name: 'Standalone comparison field' });
  await standalone.getByRole('slider').press('End');
  await expect(standalone.getByLabel('Standalone comparison value')).toHaveText('100');
});

test('binds single and multiple NTable row selections to Reactive Forms', async ({ page }) => {
  const form = page.getByRole('form', { name: 'Asset selection form' });
  const value = form.getByLabel('Asset form value');
  const event = form.getByLabel('Asset selection event');
  const set = form.getByRole('button', { name: 'Set assets', exact: true });
  const selectAll = form.getByRole('checkbox', { name: 'Select all rows' });
  const alpha = form.getByRole('checkbox', { name: 'Select row a' });
  const bravo = form.getByRole('checkbox', { name: 'Select row b' });

  await expect(alpha).toBeChecked();
  await expect(bravo).not.toBeChecked();
  await expect(value).toHaveText('a');
  await bravo.press('Space');
  await expect(bravo).toBeChecked();
  await expect(event).toHaveText('a, b');
  await expect(value).toHaveText('a');
  await expect(form.getByLabel('Asset selection touched')).toHaveText('false');
  await set.focus();
  await expect(value).toHaveText('a, b');
  await expect(form.getByLabel('Asset selection touched')).toHaveText('true');

  await set.click();
  await expect(alpha).not.toBeChecked();
  await expect(bravo).toBeChecked();
  await expect(value).toHaveText('b');
  await expect(event).toHaveText('a, b');
  await selectAll.check();
  await set.focus();
  await expect(value).toHaveText('a, b, c');
  await selectAll.uncheck();
  await set.focus();
  await expect(value).toHaveText('');
  await selectAll.check();
  await form.getByRole('button', { name: 'Disable asset selection' }).click();
  await expect(selectAll).toBeDisabled();
  await expect(alpha).toBeDisabled();
  await form.getByRole('cell', { name: 'Alpha' }).click();
  await expect(value).toHaveText('a, b, c');
  await form.getByRole('button', { name: 'Next page' }).click();
  await expect(form.getByRole('cell', { name: 'Charlie' })).toBeVisible();
  await expect(form.getByLabel('Asset form submits')).toHaveText('0');
  await form.getByRole('button', { name: 'Previous page' }).click();
  await form.getByRole('columnheader', { name: 'Name' }).dblclick();
  await expect(form.getByRole('cell', { name: 'Charlie' })).toBeVisible();

  await form.getByRole('button', { name: 'Enable asset selection' }).click();
  await expect(selectAll).toBeEnabled();
  await form.getByRole('button', { name: 'Reset assets' }).click();
  await expect(value).toHaveText('empty');
  await expect(selectAll).not.toBeChecked();
  await expect(bravo).not.toBeChecked();
  await expect(event).toHaveText('a, b, c');

  const single = page.getByRole('region', { name: 'Single asset field' });
  const selected = single.getByLabel('Single asset value');
  await expect(single.getByRole('checkbox', { name: 'Select row b' })).toBeChecked();
  await single.getByRole('cell', { name: 'Alpha' }).click();
  await expect(selected).toHaveText('a');
  await single.getByRole('cell', { name: 'Alpha' }).click();
  await expect(selected).toHaveText('empty');

  const standalone = page.getByRole('region', { name: 'Standalone asset selection' });
  await standalone.getByRole('checkbox', { name: 'Select row a' }).check();
  await expect(standalone.getByLabel('Standalone assets')).toHaveText('a');
});

test('binds NTabs selection to Reactive Forms and preserves standalone values', async ({ page }) => {
  const group = page.getByRole('region', { name: 'Responsive layout field' });
  const compact = group.getByRole('tab', { name: 'Compact' });
  const spacious = group.getByRole('tab', { name: 'Spacious' });
  const automatic = group.getByRole('tab', { name: 'Automatic' });
  const custom = group.getByRole('tab', { name: 'Custom' });
  const value = group.getByLabel('Layout form value');
  const touched = group.getByLabel('Layout touched');
  const event = group.getByLabel('Layout event');
  const setAutomatic = group.getByRole('button', { name: 'Choose automatic layout' });

  await expect(compact).toHaveAttribute('aria-selected', 'true');
  await expect(custom).toBeDisabled();
  await spacious.press('Enter');
  await expect(spacious).toHaveAttribute('aria-selected', 'true');
  await expect(compact).toHaveAttribute('aria-selected', 'false');
  await compact.focus();
  await expect(value).toHaveText('compact');
  await expect(touched).toHaveText('false');
  await expect(event).toHaveText('spacious');
  await setAutomatic.focus();
  await expect(value).toHaveText('spacious');
  await expect(touched).toHaveText('true');

  await setAutomatic.click();
  await expect(automatic).toHaveAttribute('aria-selected', 'true');
  await expect(value).toHaveText('');
  await expect(event).toHaveText('spacious');
  await group.getByRole('button', { name: 'Reset layout' }).click();
  await expect(group.getByRole('tab', { selected: true })).toHaveCount(0);
  await expect(value).toHaveText('(null)');
  await expect(touched).toHaveText('false');

  await group.getByRole('button', { name: 'Disable layout' }).click();
  await expect(compact).toBeDisabled();
  await expect(spacious).toBeDisabled();
  await expect(automatic).toBeDisabled();
  await group.getByRole('button', { name: 'Enable layout' }).click();
  await expect(spacious).toBeEnabled();
  await expect(custom).toBeDisabled();

  const standalone = page.getByRole('region', { name: 'Standalone tabs' });
  const second = standalone.getByRole('tab', { name: 'Second view' });
  await second.click();
  await expect(second).toHaveAttribute('aria-selected', 'true');
  await expect(standalone.getByLabel('Standalone tab value')).toHaveText('second');
});

test('binds NAccordionTab to boolean controls and synchronizes panels on user toggles', async ({ page }) => {
  const form = page.getByRole('form', { name: 'Disclosure form' });
  const details = form.getByRole('button', { name: 'Details', exact: true });
  const history = form.getByRole('button', { name: 'History', exact: true });
  const unavailable = form.getByRole('button', { name: 'Unavailable', exact: true });
  const detailsValue = form.getByLabel('Details form value');
  const historyValue = form.getByLabel('History form value');
  const programmatic = form.getByRole('button', { name: 'Open history programmatically' });
  const historyEvent = form.getByLabel('History event');

  await expect(details).toHaveAttribute('aria-expanded', 'true');
  await expect(history).toHaveAttribute('aria-expanded', 'false');
  await expect(unavailable).toBeDisabled();
  await history.press('Space');
  await expect(history).toHaveAttribute('aria-expanded', 'true');
  await expect(details).toHaveAttribute('aria-expanded', 'false');
  await expect(detailsValue).toHaveText('false');
  await expect(historyValue).toHaveText('false');
  await expect(historyEvent).toHaveText('true');
  await expect(form.getByLabel('History touched')).toHaveText('false');
  await programmatic.focus();
  await expect(historyValue).toHaveText('true');
  await expect(form.getByLabel('History touched')).toHaveText('true');

  await details.click();
  await expect(historyValue).toHaveText('false');
  await expect(historyEvent).toHaveText('false');
  await programmatic.focus();
  await expect(detailsValue).toHaveText('true');
  await form.getByRole('button', { name: 'Reset disclosures' }).click();
  await expect(detailsValue).toHaveText('(null)');
  await expect(historyValue).toHaveText('(null)');
  await expect(details).toHaveAttribute('aria-expanded', 'false');
  await expect(history).toHaveAttribute('aria-expanded', 'false');
  await programmatic.click();
  await expect(history).toHaveAttribute('aria-expanded', 'true');
  await expect(historyEvent).toHaveText('false');

  await form.getByRole('button', { name: 'Disable history' }).click();
  await expect(history).toBeDisabled();
  await details.click();
  await programmatic.focus();
  await expect(historyValue).toHaveText('true');
  await expect(history).toHaveAttribute('aria-expanded', 'true');
  await expect(detailsValue).toHaveText('true');
  await form.getByRole('button', { name: 'Enable history' }).click();
  await expect(history).toBeEnabled();
  await expect(unavailable).toBeDisabled();

  await form.getByRole('button', { name: 'Allow multiple panels' }).click();
  await history.click();
  await programmatic.focus();
  await expect(historyValue).toHaveText('false');
  await history.click();
  await programmatic.focus();
  await expect(historyValue).toHaveText('true');
  await expect(detailsValue).toHaveText('true');

  const standalone = page.getByRole('region', { name: 'Standalone disclosure' });
  const notes = standalone.getByRole('button', { name: 'Notes' });
  await notes.press('Enter');
  await expect(notes).toHaveAttribute('aria-expanded', 'true');
  await expect(standalone.getByLabel('Standalone panel value')).toHaveText('true');
});

test('binds NCheckbox to a boolean Reactive Forms control with requiredTrue', async ({ page }) => {
  const form = page.getByRole('form', { name: 'Checkout form' });
  const checkbox = form.getByRole('checkbox', { name: 'Accept terms' });
  const value = form.getByLabel('Terms form value');
  const valid = form.getByLabel('Terms valid');
  const touched = form.getByLabel('Terms touched');
  const edits = form.getByLabel('Terms edit count');
  const set = form.getByRole('button', { name: 'Set terms', exact: true });

  await expect(checkbox).not.toBeChecked();
  await expect(valid).toHaveText('false');
  await checkbox.press('Space');
  await expect(checkbox).toBeChecked();
  await expect(value).toHaveText('false');
  await expect(touched).toHaveText('false');
  await expect(edits).toHaveText('1');
  await set.focus();
  await expect(value).toHaveText('true');
  await expect(valid).toHaveText('true');
  await expect(touched).toHaveText('true');

  await form.getByText('Accept terms', { exact: true }).click();
  await expect(checkbox).not.toBeChecked();
  await set.focus();
  await expect(value).toHaveText('false');
  await expect(edits).toHaveText('2');

  await set.click();
  await expect(checkbox).toBeChecked();
  await expect(edits).toHaveText('2');
  await form.getByRole('button', { name: 'Disable terms' }).click();
  await expect(checkbox).toBeDisabled();
  await form.getByText('Accept terms', { exact: true }).click({ force: true });
  await expect(value).toHaveText('true');
  await form.getByRole('button', { name: 'Enable terms' }).click();
  await expect(checkbox).toBeEnabled();

  await form.getByRole('button', { name: 'Reset terms' }).click();
  await expect(checkbox).not.toBeChecked();
  await expect(valid).toHaveText('false');
  await expect(touched).toHaveText('false');
  await expect(edits).toHaveText('2');

  const standalone = page.getByRole('region', { name: 'Standalone choices' });
  await standalone.getByRole('checkbox', { name: 'Remember options' }).check();
  await expect(standalone.getByLabel('Remember value')).toHaveText('true');
});

test('binds NRadioGroup to Reactive Forms with native keyboard navigation and isolated groups', async ({ page }) => {
  const form = page.getByRole('form', { name: 'Checkout form' });
  const group = form.getByRole('radiogroup', { name: 'Delivery method' });
  const receipt = form.getByRole('radiogroup', { name: 'Receipt format' });
  const standard = group.getByRole('radio', { name: 'Standard' });
  const pickup = group.getByRole('radio', { name: 'Pickup' });
  const express = group.getByRole('radio', { name: 'Express' });
  const printed = receipt.getByRole('radio', { name: 'Printed' });
  const value = form.getByLabel('Delivery form value');
  const touched = form.getByLabel('Delivery touched');
  const event = form.getByLabel('Delivery event');
  const valid = form.getByLabel('Delivery valid');
  const set = form.getByRole('button', { name: 'Set delivery', exact: true });

  await expect(standard).toBeChecked();
  await expect(printed).toBeChecked();
  await expect(express).toBeDisabled();
  await expect(valid).toHaveText('true');
  await standard.press('ArrowDown');
  await expect(pickup).toBeFocused();
  await expect(pickup).toBeChecked();
  await expect(standard).not.toBeChecked();
  await expect(printed).toBeChecked();
  await expect(value).toHaveText('0');
  await expect(touched).toHaveText('false');
  await expect(event).toHaveText('1');
  await set.focus();
  await expect(value).toHaveText('1');
  await expect(form.getByLabel('Delivery value type')).toHaveText('number');
  await expect(touched).toHaveText('true');

  await set.click();
  await expect(standard).toBeChecked();
  await expect(event).toHaveText('1');
  await form.getByRole('button', { name: 'Disable delivery' }).click();
  await expect(standard).toBeDisabled();
  await expect(pickup).toBeDisabled();
  await expect(printed).toBeEnabled();
  await form.getByRole('button', { name: 'Enable delivery' }).click();
  await expect(pickup).toBeEnabled();
  await expect(express).toBeDisabled();

  await form.getByRole('button', { name: 'Reset delivery' }).click();
  await expect(group.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(value).toHaveText('(none)');
  await expect(valid).toHaveText('false');
  await expect(event).toHaveText('1');
  await expect(printed).toBeChecked();
  await form.evaluate((element: HTMLFormElement) => element.reset());
  await expect(printed).toBeChecked();
  await expect(group.getByRole('radio', { checked: true })).toHaveCount(0);

  const standalone = page.getByRole('radiogroup', { name: 'Preferred receipt' });
  await expect(standalone.getByRole('radio', { name: 'Email' })).toBeChecked();
  await standalone.getByRole('radio', { name: 'Printed' }).check();
  await expect(page.getByLabel('Preferred receipt value')).toHaveText('false');
});

for (const kind of ['dialog', 'drawer']) {
  test(`${kind} emits and completes when closed explicitly or by history navigation`, async ({
    page,
  }) => {
    const events = page.getByLabel('Overlay events');
    const open = page.getByRole('button', { name: `Open ${kind}` });
    const panel = page.getByRole('dialog', { name: `Test ${kind}` });

    await open.click();
    await panel.getByRole('button', { name: 'Accept' }).click();
    await expect(panel).toHaveCount(0);
    await expect(events).toHaveText('closed: accepted | complete');

    await page.evaluate(() => history.pushState({}, '', '#overlay'));
    await open.click();
    await expect(panel).toBeVisible();
    await page.goBack();
    await expect(panel).toHaveCount(0);
    await expect(events).toHaveText('closed: undefined | complete');
  });
}

test('selects a date and a range with the keyboard', async ({ page }) => {
  const single = page.getByRole('region', { name: 'Single date' });
  await single.getByRole('button', { name: 'Previous month' }).focus();
  await page.keyboard.press('Tab');
  await expect(
    single.getByRole('button', { name: 'Next month' }),
  ).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    single.getByRole('button', { name: 'Saturday, January 31, 2026' }),
  ).toBeFocused();
  await page.keyboard.press('ArrowRight');
  const february = single.getByRole('grid', { name: 'February 2026' });
  const februaryFirst = february.getByRole('button', {
    name: 'Sunday, February 1, 2026',
  });
  await expect(februaryFirst).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(
    february.getByRole('gridcell', { selected: true }),
  ).toContainText('1');
  await expect(february.locator('button[tabindex="0"]')).toHaveCount(1);

  const range = page.getByRole('region', { name: 'Date range' });
  await range.getByRole('button', { name: 'Next month' }).focus();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await expect(
    range.getByRole('button', { name: 'Sunday, February 1, 2026' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(range.getByRole('gridcell', { selected: true })).toHaveText('1');
  await page.keyboard.press('ArrowLeft');
  await expect(range.getByRole('grid', { name: 'January 2026' })).toBeVisible();
  await expect(range.getByRole('gridcell', { selected: true })).toHaveText([
    '31',
    '1',
  ]);
});

test('navigates the named NDatePicker grid across short months and leap years', async ({ page }) => {
  const single = page.getByRole('region', { name: 'Single date' });
  const initial = single.getByRole('grid', { name: 'Appointment January 2026', exact: true });
  const today = initial.getByRole('button', { name: 'Saturday, January 31, 2026' });
  await expect(today).toHaveAttribute('aria-current', 'date');
  await expect(initial).toHaveAccessibleDescription(/Page Up or Page Down.*Choose a date/);
  await today.focus();

  await page.keyboard.press('PageDown');
  const february = single.getByRole('grid', { name: 'Appointment February 2026', exact: true });
  const last = february.getByRole('button', { name: 'Saturday, February 28, 2026' });
  await expect(last).toBeFocused();
  await expect(february.getByRole('gridcell', { selected: true })).toHaveCount(0);
  await page.keyboard.press('Home');
  await expect(february.getByRole('button', { name: 'Sunday, February 22, 2026' })).toBeFocused();
  await page.keyboard.press('End');
  await expect(last).toBeFocused();

  await page.keyboard.press('Shift+PageDown');
  const shortDay = single.getByRole('button', { name: 'Sunday, February 28, 2027' });
  await expect(shortDay).toBeFocused();
  await page.keyboard.press('Shift+PageDown');
  await expect(single.getByRole('button', { name: 'Monday, February 28, 2028' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(single.getByRole('button', { name: 'Tuesday, February 29, 2028' })).toBeFocused();
  await page.keyboard.press('Shift+PageUp');
  await expect(shortDay).toBeFocused();
  await expect(single.getByRole('status')).toHaveText('Choose a date.');

  await page.keyboard.press('Enter');
  await expect(single.getByRole('status')).toHaveText('Selected date: Sunday, February 28, 2027.');
  await expect(single.getByRole('gridcell', { selected: true })).toHaveText('28');
  await expect(single.getByRole('grid').locator('button[tabindex="0"]')).toHaveCount(1);
});

test('exposes range endpoints and preserves pending changes across calendar navigation', async ({ page }) => {
  const section = page.getByRole('region', { name: 'Range control' });
  const january = section.getByRole('grid', { name: 'Report dates January 2026', exact: true });
  const value = section.getByLabel('Range value');
  const touched = section.getByLabel('Range touched');
  const start = january.getByRole('button', { name: 'Friday, January 30, 2026' });
  await expect(january).toHaveAttribute('aria-multiselectable', 'true');
  await expect(start).toHaveAccessibleDescription('Range start');
  await expect(january).toHaveAccessibleDescription(/Choose an end date/);
  await start.focus();

  await page.keyboard.press('PageDown');
  await expect(section.getByRole('button', { name: 'Saturday, February 28, 2026' })).toBeFocused();
  await page.keyboard.press('PageUp');
  await expect(section.getByRole('button', { name: 'Wednesday, January 28, 2026' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  const february = section.getByRole('grid', { name: 'Report dates February 2026', exact: true });
  const end = february.getByRole('button', { name: 'Wednesday, February 4, 2026' });
  await expect(end).toBeFocused();
  await expect(touched).toHaveText('false');
  await page.keyboard.press('Space');
  await expect(end).toHaveAccessibleDescription('Range end');
  await expect(section.locator('n-datepicker').getByRole('status')).toHaveText('Selected range: Friday, January 30, 2026 to Wednesday, February 4, 2026.');
  await expect(value).toHaveText(/2026-01-30.*\(null\)/);

  await page.keyboard.press('ArrowLeft');
  const inside = february.getByRole('button', { name: 'Tuesday, February 3, 2026' });
  await expect(inside).toBeFocused();
  await expect(inside).toHaveAccessibleDescription('Inside selected range');
  await expect(inside.locator('..')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Home');
  await expect(february.getByRole('button', { name: 'Sunday, February 1, 2026' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(january.getByRole('button', { name: 'Saturday, January 31, 2026' })).toBeFocused();
  await expect(touched).toHaveText('false');
  await expect(value).toHaveText(/2026-01-30.*\(null\)/);

  await page.keyboard.press('Tab');
  await expect(section.getByRole('button', { name: 'Today' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(section.getByRole('button', { name: 'Apply' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(section.getByLabel('Applied range')).toHaveText(/2026-01-30.*2026-02-04/);
  await expect(touched).toHaveText('false');
  await page.keyboard.press('Tab');
  await expect(section.getByRole('button', { name: 'Reset range' })).toBeFocused();
  await expect(value).toHaveText(/2026-01-30.*2026-02-04/);
  await expect(touched).toHaveText('true');
});

test('updates and disposes a chart and follows the system theme', async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-n-theme', 'dark');
  await expect(root).toHaveCSS('--n-surface-1', '#0f0f1c');
  await page.getByRole('button', { name: 'Toggle chart' }).click();
  const chart = page.locator('.n-echarts__container');
  await expect(chart).toHaveAttribute('aria-label', 'Initial chart');
  const instance = await chart.getAttribute('_echarts_instance_');
  expect(instance).toBeTruthy();

  await page.getByRole('button', { name: 'Update chart' }).click();
  await expect(chart).toHaveAttribute('aria-label', 'Updated chart');
  await expect(chart).toHaveAttribute('_echarts_instance_', instance!);

  await page.emulateMedia({ colorScheme: 'light' });
  await expect(root).toHaveAttribute('data-n-theme', 'light');
  await expect(chart).toHaveAttribute('_echarts_instance_', /\S/);
  await expect(chart).not.toHaveAttribute('_echarts_instance_', instance!);
  await expect(chart).toHaveAttribute('aria-label', 'Updated chart');

  const container = await chart.elementHandle();
  await page.getByRole('button', { name: 'Toggle chart' }).click();
  await expect(chart).toHaveCount(0);
  expect(await container!.getAttribute('_echarts_instance_')).toBeFalsy();

  await page.getByRole('button', { name: 'Light theme' }).click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(root).toHaveAttribute('data-n-theme', 'light');
  await page.getByRole('button', { name: 'System theme' }).click();
  await expect(root).toHaveAttribute('data-n-theme', 'dark');
  expect(errors).toEqual([]);
});

test('does not initialize a chart removed while the module is loading', async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  const requestStarted = Promise.withResolvers<void>();
  const releaseRequest = Promise.withResolvers<void>();
  await page.route(`${origin}/**/*.js`, async (route) => {
    requestStarted.resolve();
    await releaseRequest.promise;
    await route.fallback();
  });

  const toggle = page.getByRole('button', { name: 'Toggle chart' });
  const chart = page.locator('.n-echarts__container');
  try {
    await toggle.click();
    const discarded = await chart.elementHandle();
    await requestStarted.promise;
    await toggle.click();
    await expect(chart).toHaveCount(0);

    releaseRequest.resolve();
    await toggle.click();
    await expect(chart).toHaveAttribute('aria-label', 'Initial chart');
    expect(await discarded!.getAttribute('_echarts_instance_')).toBeFalsy();
    expect(
      await discarded!.evaluate((element) => element.childElementCount),
    ).toBe(0);
    expect(errors).toEqual([]);
  } finally {
    releaseRequest.resolve();
  }
});

async function dragTo(page: Page, item: Locator, over: Locator, ratio: number) {
  await item.scrollIntoViewIfNeeded();
  const from = (await item.boundingBox())!;
  const to = (await over.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height * ratio, {
    steps: 12,
  });
  await page.mouse.up();
}

test('moves the dragged NPickList item while the lists are filtered', async ({ page }) => {
  const queue = page.getByRole('region', { name: 'Filtered queue' });
  const source = queue.getByLabel('Filtered source');
  const target = queue.getByLabel('Filtered target');
  const item = (name: string) => queue.getByRole('button', { name, exact: true });

  await queue.getByLabel('Filter source items').fill('match');
  await dragTo(page, item('Match one'), item('Match two'), 0.8);
  await expect(source).toHaveText(
    'Apple, Banana, Match two, Match one, Match three',
  );

  await queue.getByLabel('Filter target items').fill('kept');
  await dragTo(page, item('Match three'), item('Kept two'), 0.2);
  await expect(source).toHaveText('Apple, Banana, Match two, Match one');
  await expect(target).toHaveText('Kept one, Other, Match three, Kept two');
});

test('exports RFC 4180 CSV from NTable and NTreeTable', async ({ page }) => {
  const csv = async (id: string) =>
    JSON.parse((await page.getByTestId(id).textContent())!);
  expect(await csv('table-csv')).toBe(
    '"Name","Note ""x"""\r\n"Monitor 27"" 4K","a,b\nc\\d"',
  );
  expect(await csv('tree-csv')).toBe('"Name"\r\n"Root ""1"""\r\n"  Child"');
});

for (const selector of ['n-table', 'n-tree-table']) {
  test(`sorts ${selector} columns with the keyboard`, async ({ page }) => {
    const table = page
      .getByRole('region', { name: 'Sortable tables' })
      .locator(selector);
    const header = table.getByRole('columnheader', { name: 'Name' });
    const cells = table.locator('tbody td');
    await expect(header).not.toHaveAttribute('aria-sort');
    await table.getByRole('button', { name: 'Name', exact: true }).press('Enter');
    await expect(header).toHaveAttribute('aria-sort', 'ascending');
    await expect(cells).toHaveText(['a', 'b', 'c']);
    await table.getByRole('button', { name: 'Name', exact: true }).press('Enter');
    await expect(header).toHaveAttribute('aria-sort', 'descending');
    await expect(cells).toHaveText(['c', 'b', 'a']);
  });
}

test('emits the original NTree node on selection, also while filtered', async ({ page }) => {
  const tree = page.getByRole('region', { name: 'Selectable tree' });
  const selected = tree.getByLabel('Selected nodes');
  await tree.getByText('Leaf node', { exact: true }).click();
  await expect(selected).toHaveText('Leaf node:true');
  await tree.getByLabel('Filter tree nodes').fill('leaf');
  await tree.getByText('Branch node', { exact: true }).click();
  await expect(selected).toHaveText('Leaf node:true | Branch node:true');
});

test('places alternate NTimeline items on both sides of a shared rail', async ({ page }) => {
  const timeline = page.getByRole('region', { name: 'Alternate timeline' });
  const dots = timeline.locator('.n-timeline-item__dot');
  const bodies = timeline.locator('.n-timeline-item__body');
  const dot = await Promise.all([0, 1, 2].map((i) => dots.nth(i).boundingBox()));
  const body = await Promise.all([0, 1, 2].map((i) => bodies.nth(i).boundingBox()));
  expect(dot[1]!.x).toBeCloseTo(dot[0]!.x, 0);
  expect(dot[2]!.x).toBeCloseTo(dot[0]!.x, 0);
  expect(body[0]!.x).toBeGreaterThan(dot[0]!.x);
  expect(body[1]!.x + body[1]!.width).toBeLessThanOrEqual(dot[1]!.x);
  expect(body[2]!.x).toBeGreaterThan(dot[2]!.x);
  expect(Math.abs(body[1]!.y - dot[1]!.y)).toBeLessThan(10);
});

/** Presses each key in turn and checks which element has focus afterwards. */
async function pressAndExpectFocus(
  page: Page,
  steps: [key: string, focused: Locator][],
) {
  for (const [key, focused] of steps) {
    await page.keyboard.press(key);
    await expect(focused, `focus after ${key}`).toBeFocused();
  }
}

test('navigates popup menus with the keyboard and restores focus', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Keyboard menus' });
  const chosen = region.getByLabel('Chosen items');
  const trigger = region.getByRole('button', { name: 'Open menu' });
  const menu = page.getByRole('menu', { name: 'Popup actions' });
  const item = (name: string) => menu.getByRole('menuitem', { name });

  await trigger.focus();
  await pressAndExpectFocus(page, [
    ['Enter', item('Copy')],
    ['ArrowDown', item('Paste')],
    ['ArrowDown', item('Remove')],
    ['ArrowDown', item('Copy')],
    ['ArrowUp', item('Remove')],
    ['Home', item('Copy')],
    ['End', item('Remove')],
    ['p', item('Paste')],
    ['Escape', trigger],
  ]);
  await expect(menu).toHaveCount(0);

  await page.keyboard.press('Enter');
  await expect(item('Copy')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(trigger).toBeFocused();
  await expect(chosen).toHaveText('Copy');

  const contextTrigger = region.getByRole('button', { name: 'Open context menu' });
  const context = page.getByRole('menu', { name: 'Context menu' });
  const entry = (name: string) => context.getByRole('menuitem', { name, exact: true });
  await contextTrigger.focus();
  await pressAndExpectFocus(page, [
    ['Enter', entry('File')],
    ['ArrowRight', entry('New')],
    ['ArrowDown', entry('Open')],
    ['ArrowLeft', entry('File')],
    ['ArrowDown', entry('Help')],
    ['End', entry('Edit')],
    ['Enter', entry('Undo')],
    ['Escape', entry('Edit')],
  ]);
  await expect(entry('Edit')).toHaveAttribute('aria-expanded', 'false');
  await pressAndExpectFocus(page, [['Escape', contextTrigger]]);
  await expect(context).toHaveCount(0);
  await expect(chosen).toHaveText('Copy');
});

test('navigates NMenubar, NMegaMenu, NTieredMenu and NDock with the keyboard', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Keyboard menus' });
  const chosen = region.getByLabel('Chosen items');

  const bar = region.locator('n-menubar');
  const barItem = (name: string) => bar.getByRole('menuitem', { name, exact: true });
  await expect(bar.locator('[role="menuitem"][tabindex="0"]')).toHaveCount(1);
  await barItem('File').focus();
  await pressAndExpectFocus(page, [
    ['ArrowRight', barItem('Help')],
    ['ArrowLeft', barItem('File')],
    ['ArrowDown', barItem('New')],
    ['ArrowDown', barItem('Open')],
    ['Escape', barItem('File')],
  ]);
  await expect(barItem('File')).toHaveAttribute('aria-expanded', 'false');
  await pressAndExpectFocus(page, [
    ['ArrowUp', barItem('Open')],
    ['ArrowLeft', barItem('Edit')],
  ]);
  await expect(barItem('Undo')).toBeVisible();
  await expect(barItem('Open')).toHaveCount(0);
  await pressAndExpectFocus(page, [
    ['ArrowDown', barItem('Undo')],
    ['Enter', barItem('Edit')],
  ]);
  await expect(barItem('Undo')).toHaveCount(0);
  await expect(chosen).toHaveText('Undo');

  const mega = region.locator('n-mega-menu');
  const megaItem = (name: string) => mega.getByRole('menuitem', { name, exact: true });
  await megaItem('Products').focus();
  await pressAndExpectFocus(page, [
    ['ArrowDown', megaItem('Agents')],
    ['ArrowDown', megaItem('Hosting')],
    ['ArrowRight', megaItem('Pricing')],
  ]);
  await expect(megaItem('Hosting')).toHaveCount(0);

  const tiered = region.locator('n-tiered-menu');
  const tieredItem = (name: string) => tiered.getByRole('menuitem', { name, exact: true });
  await tieredItem('File').focus();
  await pressAndExpectFocus(page, [
    ['ArrowRight', tieredItem('New')],
    ['ArrowDown', tieredItem('Open')],
    ['ArrowLeft', tieredItem('File')],
  ]);
  await expect(tieredItem('Open')).toHaveCount(0);
  await pressAndExpectFocus(page, [
    ['ArrowRight', tieredItem('New')],
    [' ', tieredItem('File')],
  ]);
  await expect(chosen).toHaveText('Undo | New');

  const dock = region.locator('n-dock');
  const dockItem = (name: string) => dock.getByRole('menuitem', { name, exact: true });
  await dockItem('Mail').focus();
  await pressAndExpectFocus(page, [
    ['ArrowRight', dockItem('Music')],
    ['End', dockItem('Photos')],
    ['ArrowRight', dockItem('Mail')],
  ]);
  await page.keyboard.press('Enter');
  await expect(chosen).toHaveText('Undo | New | Mail');
});

test('navigates NTree with the keyboard', async ({ page }) => {
  const tree = page.getByRole('tree', { name: 'Files' });
  const row = (name: string) => tree.getByRole('treeitem', { name, exact: true });
  await expect(tree.locator('[role="treeitem"][tabindex="0"]')).toHaveCount(1);
  await row('src').focus();
  // Collapsed children are skipped.
  await pressAndExpectFocus(page, [
    ['ArrowDown', row('README')],
    ['Home', row('src')],
    ['ArrowRight', row('src')],
  ]);
  await expect(row('src')).toHaveAttribute('aria-expanded', 'true');
  await pressAndExpectFocus(page, [
    ['ArrowRight', row('main.ts')],
    ['ArrowDown', row('app.ts')],
    ['ArrowLeft', row('src')],
    ['End', row('README')],
    ['Enter', row('README')],
  ]);
  await expect(page.getByLabel('Chosen items')).toHaveText('README');
});

test('keeps the size of the NTree and NPickList search fields', async ({
  page,
}) => {
  const tree = page.getByRole('textbox', { name: 'Filter tree nodes' }).first();
  const list = page
    .getByRole('textbox', { name: 'Filter source items' })
    .first();

  // The global input styles must not win over the component.
  await expect(tree).toHaveCSS('height', '32px');
  await expect(tree).toHaveCSS('padding-left', '28px');
  await expect(list).toHaveCSS('height', '28px');
  await expect(list).toHaveCSS('padding-left', '8px');

  // The text starts after the icon, and the focus ring still shows.
  const icon = (await page.locator('.nn-tree-search-ico').first().boundingBox())!;
  const field = (await tree.boundingBox())!;
  expect(icon.x + icon.width).toBeLessThanOrEqual(field.x + 28);
  await tree.focus();
  await expect(tree).toHaveCSS('box-shadow', /0px 0px 0px 3px/);

  await page.evaluate(() =>
    document.documentElement.classList.add('n-density-touch'),
  );
  await expect(tree).toHaveCSS('height', '44px');
  await expect(list).toHaveCSS('height', '44px');
});

test('selects from NTreeSelect and NCascadeSelect with the keyboard', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Keyboard trees' });
  const folder = region.getByRole('combobox', { name: 'Folder', exact: true });
  const active = page.locator('.n-tree-select__row--active');
  await folder.focus();
  await page.keyboard.press('ArrowDown');
  await expect(active).toContainText('Work');
  await expect(folder).toHaveAttribute('aria-activedescendant', (await active.getAttribute('id'))!);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(active).toContainText('Plans');
  await page.keyboard.press('ArrowDown');
  await expect(active).toContainText('Notes');
  await page.keyboard.press('Enter');
  await expect(region.getByLabel('Chosen folder')).toHaveText('notes');
  await expect(folder).toBeFocused();
  await expect(folder).toHaveAttribute('aria-expanded', 'false');

  const cascade = region.getByRole('combobox', { name: 'Region' });
  const option = (name: string) =>
    page.getByRole('tree', { name: 'Region' }).getByRole('treeitem', { name, exact: true });
  await cascade.focus();
  await pressAndExpectFocus(page, [
    ['ArrowDown', option('Europe')],
    ['ArrowRight', option('Spain')],
    ['ArrowDown', option('France')],
    ['ArrowLeft', option('Europe')],
    ['ArrowDown', option('Asia')],
    ['ArrowRight', option('Japan')],
    ['Enter', cascade],
  ]);
  await expect(region.getByLabel('Chosen region')).toHaveText('jp');

  await page.keyboard.press('ArrowDown');
  await expect(option('Japan')).toBeFocused();
  await region.getByRole('button', { name: 'After trees' }).focus();
  await expect(cascade).toHaveAttribute('aria-expanded', 'false');
});

test('filters and selects NTreeSelect nodes without leaving the filter', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Keyboard trees' });
  const field = region.getByRole('combobox', { name: 'Filtered folder' });
  const filter = page.getByLabel('Filter tree options');
  const active = page.locator('.n-tree-select__row--active');
  await field.click();
  await filter.fill('notes');
  await expect(active).toContainText('Work');
  await page.keyboard.press('ArrowDown');
  await expect(active).toContainText('Notes');
  await expect(filter).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(field).toContainText('Notes');
  await expect(field).toBeFocused();
});

test('operates NSplitButton, NSplitView and NCommandPalette with the keyboard', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Keyboard actions' });
  const chosen = page.getByLabel('Chosen items');
  const caret = region.getByRole('button', { name: 'Deploy options' });
  const menu = page.getByRole('menu', { name: 'Deploy options' });
  const item = (name: string) => menu.getByRole('menuitem', { name });
  await caret.focus();
  await pressAndExpectFocus(page, [
    ['Enter', item('Staging')],
    ['ArrowDown', item('Production')],
    ['Escape', caret],
    ['Enter', item('Staging')],
    ['End', item('Production')],
    ['Enter', caret],
  ]);
  await expect(menu).toHaveCount(0);
  await expect(chosen).toHaveText('Production');

  // One press emits `click` once: the native event must not reach the host too.
  await region.getByRole('button', { name: 'Deploy', exact: true }).click();
  await expect(chosen).toHaveText('Production | Deploy');

  const gutter = region.getByRole('separator', { name: 'Resize editor' });
  await expect(gutter).toHaveAttribute('aria-orientation', 'vertical');
  await gutter.press('ArrowRight');
  await expect(gutter).toHaveAttribute('aria-valuenow', '52');
  await gutter.press('End');
  await expect(gutter).toHaveAttribute('aria-valuenow', '70');
  await gutter.press('Home');
  await expect(gutter).toHaveAttribute('aria-valuenow', '20');

  await region.getByRole('button', { name: 'Show palette' }).click();
  const search = region.getByRole('combobox', { name: 'Search commands' });
  const option = region.getByRole('option', { name: 'Open file' });
  await expect(search).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(option).toHaveAttribute('aria-selected', 'true');
  await expect(search).toHaveAttribute('aria-activedescendant', (await option.getAttribute('id'))!);
  await page.keyboard.press('Enter');
  await expect(chosen).toHaveText('Production | Deploy | Open file');
});

test('reports actions from dismissible components', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Dismissible' });
  for (const name of [
    'Close alert',
    'Remove chip Beta',
    'Preview',
    'Download',
    'Retry',
    'Remove',
    'Assistant · Listening',
    // Reported once its exit animation ends.
    'Close message',
  ]) {
    await region.getByRole('button', { name, exact: true }).press('Enter');
  }
  await expect(page.getByLabel('Interaction log')).toHaveText(
    'alert closed | chip removed | preview | download | retry | removed | orb | message closed',
  );
  await expect(region.getByText('Saved')).toHaveCount(0);
});

test('opens NDialog and NDrawer by binding and restores focus', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Overlays' });
  const openDialog = region.getByRole('button', { name: 'Show settings' });
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await openDialog.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(':focus')).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Maximize dialog' }).click();
  await expect(
    dialog.getByRole('button', { name: 'Restore dialog size' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(openDialog).toBeFocused();

  const openDrawer = region.getByRole('button', { name: 'Show filters' });
  const drawer = page.getByRole('dialog', { name: 'Filters' });
  await openDrawer.press('Enter');
  await expect(drawer.locator(':focus')).toHaveCount(1);
  await drawer.getByRole('button', { name: 'Close drawer' }).click();
  await expect(drawer).toHaveCount(0);
  await expect(openDrawer).toBeFocused();
});

test('confirms and rejects through NConfirmDialog and NConfirmPopup', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Overlays' });
  const log = page.getByLabel('Interaction log');
  const remove = region.getByRole('button', { name: 'Delete project' });
  const confirm = page.getByRole('alertdialog');
  await remove.press('Enter');
  await expect(confirm).toContainText('This cannot be undone.');
  await confirm.getByRole('button', { name: 'Cancel' }).click();
  await expect(log).toHaveText('kept');
  await expect(confirm).toHaveCount(0);
  await expect(remove).toBeFocused();
  await remove.press('Enter');
  await confirm.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(log).toHaveText('kept | deleted');
  await expect(confirm).toHaveCount(0);

  const archive = region.getByRole('button', { name: 'Archive' });
  await archive.press('Enter');
  await expect(confirm).toContainText('Archive it?');
  await confirm.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(log).toHaveText('kept | deleted | archived');
  await expect(confirm).toHaveCount(0);
  await expect(archive).toBeFocused();
});

test('moves focus into NPopover and back, and closes a toast', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Overlays' });
  const open = region.getByRole('button', { name: 'Open popover' });
  const copy = page.getByRole('button', { name: 'Copy link' });
  await open.press('Enter');
  await expect(copy).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(copy).toHaveCount(0);
  await expect(open).toBeFocused();

  await region.getByRole('button', { name: 'Notify' }).click();
  await expect(page.getByText('Deployed')).toBeVisible();
  await page.getByRole('button', { name: 'Close toast' }).click();
  await expect(page.getByText('Deployed')).toHaveCount(0);
});

test('keeps hidden content of panels and NSpeedDial out of the tab order', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Panels' });
  const details = region.getByRole('button', { name: 'Collapse panel' });
  const advanced = region.getByRole('button', { name: 'Advanced', exact: true });
  await details.press('Enter');
  await advanced.press('Enter');
  await expect(advanced).toHaveAttribute('aria-expanded', 'false');
  const expand = region.getByRole('button', { name: 'Expand panel' });
  await expand.focus();
  await pressAndExpectFocus(page, [['Tab', advanced]]);
  await page.keyboard.press('Tab');
  const rename = region.getByRole('button', { name: 'Rename project' });
  await expect(rename).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(region.getByLabel('Project name')).toBeFocused();
  await region.getByRole('button', { name: 'Close inline editor' }).press('Enter');
  await expect(rename).toBeFocused();

  const gutter = region.getByRole('separator', { name: 'Resize split panes' });
  await pressAndExpectFocus(page, [['Tab', gutter]]);
  await page.keyboard.press('ArrowRight');
  await expect(gutter).toHaveAttribute('aria-valuenow', '55');
  await page.keyboard.press('End');
  await expect(gutter).toHaveAttribute('aria-valuenow', '80');

  const create = region.getByRole('button', { name: 'Create' });
  const newPage = region.getByRole('button', { name: 'New page' });
  await pressAndExpectFocus(page, [['Tab', create]]);
  await page.keyboard.press('Enter');
  await expect(newPage).toBeVisible();
  await newPage.press('Enter');
  await expect(page.getByLabel('Interaction log')).toHaveText('new page');
  await page.keyboard.press('Escape');
  await expect(create).toBeFocused();
  await expect(newPage).toBeHidden();
});

test('operates NBreadcrumb, NSidebar, NPaginator and NScrollTop', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Navigation' });
  const log = page.getByLabel('Interaction log');
  await region.getByRole('button', { name: 'Team' }).click();
  await region.getByRole('button', { name: 'Inbox' }).click();
  await expect(region.getByRole('button', { name: 'Billing' })).toBeDisabled();
  await expect(log).toHaveText('crumb 1 | inbox');

  const pages = region.getByRole('navigation', { name: 'Results pages' });
  await pages.getByRole('button', { name: 'Last page' }).click();
  await expect(pages.getByRole('button', { name: 'Page 10' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(pages.getByRole('button', { name: 'Next page' })).toBeDisabled();
  const jump = pages.getByLabel('Jump to page number');
  await jump.fill('3');
  await jump.press('Enter');
  await expect(log).toHaveText('crumb 1 | inbox | first 90 | first 20');

  const area = region.getByTestId('scroll-area');
  const back = region.getByRole('button', { name: 'Scroll back to top' });
  await expect(back).toHaveCount(0);
  await area.evaluate((element) => element.scrollTo(0, 400));
  await back.click();
  await expect.poll(() => area.evaluate((element) => element.scrollTop)).toBe(0);
});

test('edits NInputTags, NOrderList, NOrgChart, NDataView and NTerminal', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Collections' });
  const tags = region.getByRole('textbox', { name: 'Labels' });
  const tagsValue = region.getByLabel('Labels value');
  await tags.fill('two');
  await tags.press('Enter');
  await tags.fill('two');
  await tags.press('Enter');
  await expect(tagsValue).toHaveText('one,two');
  await tags.fill('');
  await tags.press('Backspace');
  await expect(tagsValue).toHaveText('one');

  const queue = region.getByRole('listbox', { name: 'Queue' });
  const first = queue.getByRole('option', { name: 'First' });
  await first.focus();
  await page.keyboard.press('Alt+ArrowDown');
  await expect(region.getByLabel('Queue value')).toHaveText('Second,First,Third');
  await expect(first).toBeFocused();
  await page.keyboard.press('Alt+ArrowDown');
  await expect(region.getByLabel('Queue value')).toHaveText('Second,Third,First');
  await expect(region.getByText('Moved First to position 3 of 3')).toBeAttached();
  await region.getByRole('button', { name: 'Undo last reorder' }).click();
  await expect(region.getByLabel('Queue value')).toHaveText('Second,First,Third');

  const cto = region.getByRole('button', { name: 'CTO', exact: true });
  await cto.press('Enter');
  await expect(cto).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Interaction log')).toHaveText('node CTO');
  await region.getByRole('button', { name: 'Collapse CEO' }).press('Enter');
  await expect(cto).toHaveCount(0);

  await region.getByRole('textbox', { name: 'Filter items' }).fill('bet');
  await expect(region.getByText('Beta')).toBeVisible();
  await expect(region.getByText('Alpha')).toHaveCount(0);

  const shell = region.getByRole('textbox', { name: 'Shell' });
  await shell.fill('build');
  await shell.press('Enter');
  await expect(region.getByRole('log')).toContainText('ran build');
  await expect(shell).toHaveValue('');
  await shell.press('ArrowUp');
  await expect(shell).toHaveValue('build');
});

test('renders only the visible rows of a large NTable', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Large table' });
  const viewport = region.getByRole('region', { name: 'People' });
  const table = region.getByRole('table', { name: 'People' });
  const cell = (name: string) => table.getByRole('cell', { name, exact: true });
  const rowCount = () => table.locator('tbody tr[aria-rowindex]').count();
  await expect(table).toHaveAttribute('aria-rowcount', '10001');
  await expect(cell('PERSON 1')).toBeVisible();
  expect(await rowCount()).toBeLessThan(40);

  // The scroll height must match the rows that are not in the DOM.
  const heights = await viewport.evaluate((element) => ({
    content: element.scrollHeight,
    header: element.querySelector('thead')!.getBoundingClientRect().height,
  }));
  expect(Math.abs(heights.content - heights.header - 400_000)).toBeLessThan(40);

  const checkbox = table.getByRole('checkbox', { name: 'Select row 1', exact: true });
  await checkbox.press('Space');
  await expect(region.getByLabel('Selected people')).toHaveText('1');
  await viewport.evaluate((element) => element.scrollTo(0, 200_000));
  await expect(cell('PERSON 5001')).toBeVisible();
  await expect(checkbox).toHaveCount(0);
  await expect(viewport).toBeFocused();
  expect(await rowCount()).toBeLessThan(40);
  await viewport.evaluate((element) => element.scrollTo(0, element.scrollHeight));
  await expect(cell('PERSON 10000')).toBeVisible();

  await table.getByRole('checkbox', { name: 'Select all rows' }).click();
  await expect(region.getByLabel('Selected people')).toHaveText('10000');

  // Filtering while scrolled down must not leave the table blank.
  await region.getByRole('textbox', { name: 'Filter table rows' }).fill('person 999');
  await expect(cell('PERSON 999')).toBeVisible();
});

test('sorts numbers and dates of NTable by value', async ({ page }) => {
  const table = page.getByRole('table', { name: 'People' });
  const firstRow = table.locator('tbody tr[aria-rowindex="2"]');
  await table.getByRole('button', { name: 'Balance' }).click();
  await expect(firstRow).toContainText('-5000.0');
  await table.getByRole('button', { name: 'Balance' }).click();
  await expect(firstRow).toContainText('4999.0');
  await table.getByRole('button', { name: 'Joined' }).click();
  await expect(firstRow).toContainText('PERSON 10000');
  await table.getByRole('button', { name: 'Joined' }).click();
  await expect(firstRow).toContainText('2026-01-01');
});

test('translates the texts of the components and formats dates by locale', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Textos' });
  await expect(region.getByText('enero 2026')).toBeVisible();
  await expect(region.getByRole('columnheader').first()).toHaveAttribute(
    'aria-label',
    'lunes',
  );
  const grid = region.getByRole('grid');
  const day = grid.getByRole('button', { name: 'miércoles, 14 de enero de 2026' });
  await day.press('Home');
  await expect(
    grid.getByRole('button', { name: 'lunes, 12 de enero de 2026' }),
  ).toBeFocused();
  await day.click();
  await expect(
    region.getByText('Fecha elegida: miércoles, 14 de enero de 2026.'),
  ).toBeAttached();
  const pages = region.getByRole('navigation', { name: 'Paginación' });
  await expect(pages.getByRole('button', { name: 'Página siguiente' })).toBeEnabled();
  await expect(pages).toContainText('1–10 de 30');
  await expect(region.getByText('Sin datos')).toBeVisible();
});

test('renders every component on the server and hydrates it without errors', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      problems.push(message.text());
    }
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.reload();
  await expect(page.getByRole('region', { name: 'Display' })).toBeVisible();

  const html = readFileSync(join(browserFiles, 'index.html'), 'utf8');
  for (const text of ['Card title', 'Chat message', 'Cell Folder', 'Line 12']) {
    expect(html).toContain(text);
  }
  expect(html).toContain('ngh=');
  // Angular removes the hydration marks of the views that it reuses.
  await expect(page.locator('[ngh]')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('describes its trigger from NTooltip, also inside NButton', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Hints' });
  const save = region.getByRole('button', { name: 'Save draft' });
  await save.focus();
  await expect(page.getByRole('tooltip')).toHaveText('Saves the draft');
  // The tooltip adds its text to the description that the app provides.
  await expect(save).toHaveAccessibleDescription(
    'Only you can see it. Saves the draft',
  );
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await expect(save).toHaveAccessibleDescription('Only you can see it.');

  const publish = region.getByRole('button', { name: 'Publish page' });
  await publish.hover();
  await expect(publish).toHaveAccessibleDescription('Publishes the page');
  await page.mouse.move(0, 0);
  await expect(page.getByRole('tooltip')).toHaveCount(0);
});

test('announces the nPopover state and moves focus in and out', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Hints' });
  const actions = region.getByRole('button', { name: 'Page actions' });
  const duplicate = page.getByRole('button', { name: 'Duplicate' });
  await expect(actions).toHaveAttribute('aria-haspopup', 'dialog');
  await expect(actions).toHaveAttribute('aria-expanded', 'false');
  await actions.press('Enter');
  await expect(duplicate).toBeFocused();
  await expect(actions).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(duplicate).toHaveCount(0);
  await expect(actions).toBeFocused();
  await expect(actions).toHaveAttribute('aria-expanded', 'false');

  // Without controls inside, the panel itself takes the focus.
  const history = region.getByRole('button', { name: 'Page history' });
  await history.press('Enter');
  await expect(page.getByRole('dialog')).toBeFocused();
  await expect(history).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(history).toBeFocused();

  const lastEdit = region.getByRole('button', { name: 'Last edit' });
  await lastEdit.focus();
  await expect(lastEdit).toHaveAccessibleDescription('Edited today');
  await expect(lastEdit).toBeFocused();
  await expect(lastEdit).not.toHaveAttribute('aria-expanded');
});

test('applies the behavior directives', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Directives' });
  const digits = region.getByLabel('Digits', { exact: true });
  await digits.pressSequentially('1a2-3');
  await expect(region.getByLabel('Digits value')).toHaveText('123');

  await region.getByRole('button', { name: 'Open trap' }).press('Enter');
  const first = region.getByRole('button', { name: 'Trap first' });
  const last = region.getByRole('button', { name: 'Trap last' });
  await expect(first).toBeFocused();
  await pressAndExpectFocus(page, [
    ['Tab', last],
    ['Tab', first],
    ['Shift+Tab', last],
  ]);
  await page.keyboard.press('Enter');
  await expect(last).toHaveCount(0);

  await region.getByRole('button', { name: 'Show search' }).click();
  await expect(region.getByLabel('Page search')).toBeFocused();
  await region.getByRole('button', { name: 'Toggle details' }).click();
  await expect(region.getByTestId('details')).toHaveClass(/is-open/);
  await expect(region.getByTestId('bound')).toHaveAttribute('title', 'Bound title');

  const blocked = region.getByRole('button', { name: 'Blocked action' });
  await region.getByRole('button', { name: 'Toggle block' }).click();
  await expect(region.getByTestId('classes')).toHaveClass(/busy/);
  await expect(region.locator('n-block-ui').getByRole('status')).toHaveText('Saving');
  await blocked.focus();
  await expect(blocked).not.toBeFocused();
  await region.getByRole('button', { name: 'Toggle block' }).click();
  await expect(region.locator('n-block-ui').getByRole('status')).toHaveCount(0);
  await blocked.focus();
  await expect(blocked).toBeFocused();

  for (const name of ['input', 'password', 'notes']) {
    await expect(region.getByLabel(`No placeholder ${name}`)).toHaveJSProperty(
      'placeholder',
      '',
    );
  }
});

test('follows NStepper, NTabPanel and NVirtualScroller', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Sequences' });
  const current = region.locator('[aria-current="step"]');
  await expect(current).toHaveText('Plan');
  await region.getByRole('button', { name: 'Next step' }).click();
  await expect(current).toHaveText('Build');
  await expect(region.getByRole('listitem').filter({ hasText: 'Plan' })).toContainText(
    'Completed',
  );
  await expect(region.getByRole('group', { name: 'Build' })).toHaveText('Build content');

  await expect(region.getByText('Tests panel')).toBeHidden();
  await region.getByRole('tab', { name: 'Tests' }).click();
  await expect(region.getByText('Tests panel')).toBeVisible();
  await expect(region.getByText('Code panel')).toBeHidden();

  const lines = region.getByRole('list', { name: 'Log lines' });
  await expect(lines.getByText('Line 1', { exact: true })).toBeVisible();
  await lines.press('End');
  await expect(lines.getByText('Line 1000', { exact: true })).toBeVisible();
  expect(await lines.getByRole('listitem').count()).toBeLessThan(30);
});

test('operates NCarousel, NGallery and NFileUpload', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Media', exact: true });
  const carousel = region.getByRole('region', { name: 'Releases' });
  await carousel.getByRole('button', { name: 'Next slide' }).click();
  await expect(region.getByLabel('Carousel page')).toHaveText('1');
  await carousel.press('ArrowRight');
  await expect(region.getByLabel('Carousel page')).toHaveText('2');
  await expect(carousel.getByRole('button', { name: 'Next slide' })).toBeDisabled();

  await region.getByRole('button', { name: 'Next image' }).click();
  await expect(region.getByLabel('Gallery image')).toHaveText('1');
  const fullscreen = region.getByRole('button', { name: 'Open fullscreen preview' });
  await fullscreen.press('Enter');
  const preview = page.getByRole('dialog', { name: 'Blue image' });
  await expect(
    preview.getByRole('button', { name: 'Close fullscreen preview' }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(preview).toHaveCount(0);
  await expect(fullscreen).toBeFocused();

  const upload = region.locator('n-file-upload');
  await upload.locator('input[type=file]').setInputFiles([
    { name: 'small.txt', mimeType: 'text/plain', buffer: Buffer.from('ok') },
    { name: 'large.txt', mimeType: 'text/plain', buffer: Buffer.from('x'.repeat(11)) },
  ]);
  await expect(upload.getByRole('alert')).toContainText('large.txt');
  const entry = upload.getByRole('listitem');
  await expect(entry).toHaveCount(1);
  await expect(entry).toContainText('Pending');
  await upload.getByRole('button', { name: 'Upload', exact: true }).click();
  await expect(region.getByLabel('Upload requests')).toHaveText('1');
  // Only the app knows when the file has arrived.
  await expect(entry).toContainText('Uploading');
  await region.getByRole('button', { name: 'Finish upload' }).click();
  await expect(entry).toContainText('Uploaded');
  await entry.getByRole('button', { name: 'Remove small.txt' }).click();
  await expect(entry).toHaveCount(0);
});

test('keeps closed NAccordion content out of reach and shows long content whole', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Sequences' });
  const header = region.getByRole('button', { name: 'Long section' });
  const action = region.getByRole('button', { name: 'Section action' });
  await header.focus();
  await page.keyboard.press('Tab');
  await expect(action).not.toBeFocused();
  await header.press('Enter');
  await expect(header).toHaveAttribute('aria-expanded', 'true');
  await pressAndExpectFocus(page, [['Tab', action]]);
  // The content is 600px high.
  await expect
    .poll(async () => (await region.locator('n-accordion-tab').boundingBox())?.height)
    .toBeGreaterThan(600);
});

test('shows NMeterGroup shares of its maximum and NChatMessage times', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Display' });
  await expect(region.locator('n-meter-group')).toContainText('(25%)');
  await expect(region.locator('n-chat time')).toHaveText(/^10:24\sAM$/);
});

/** Element that announces the state of each control, and the role of its parts. */
const fieldStates: {
  field: string;
  target: (root: Locator) => Locator;
  /** How a required field is announced. Sliders always have a value. */
  required?: 'attribute' | 'name';
  /** Parts that receive focus, when the target does not. */
  parts?: 'button' | 'radio' | 'textbox';
  /** Roles such as `group` do not support `aria-invalid`. */
  invalid?: false;
}[] = [
  { field: 'autocomplete', target: (root) => root.getByRole('combobox'), required: 'attribute' },
  { field: 'cascade-select', target: (root) => root.getByRole('combobox'), required: 'attribute' },
  { field: 'checkbox', target: (root) => root.getByRole('checkbox'), required: 'attribute' },
  { field: 'color-picker', target: (root) => root.getByRole('group'), required: 'name', parts: 'button', invalid: false },
  { field: 'datepicker', target: (root) => root.getByRole('grid'), required: 'name', parts: 'button', invalid: false },
  { field: 'datepicker-popup', target: (root) => root.getByRole('combobox'), required: 'attribute' },
  { field: 'file-upload', target: (root) => root.getByRole('group'), required: 'name', parts: 'button', invalid: false },
  { field: 'input', target: (root) => root.getByRole('textbox'), required: 'attribute' },
  { field: 'input-number', target: (root) => root.getByRole('spinbutton'), required: 'attribute' },
  { field: 'input-otp', target: (root) => root.getByRole('group'), required: 'name', parts: 'textbox', invalid: false },
  { field: 'input-tags', target: (root) => root.getByRole('textbox'), required: 'attribute' },
  { field: 'knob', target: (root) => root.getByRole('slider') },
  { field: 'listbox', target: (root) => root.getByRole('listbox'), required: 'attribute' },
  { field: 'multi-select', target: (root) => root.getByRole('button'), required: 'name', invalid: false },
  { field: 'password', target: (root) => root.getByRole('textbox'), required: 'attribute' },
  { field: 'radio-group', target: (root) => root.getByRole('radiogroup'), required: 'attribute', parts: 'radio' },
  { field: 'rating', target: (root) => root.getByRole('group'), required: 'name', parts: 'button', invalid: false },
  { field: 'select', target: (root) => root.getByRole('combobox'), required: 'attribute' },
  { field: 'select-button', target: (root) => root.getByRole('group'), required: 'name', parts: 'button', invalid: false },
  { field: 'slider', target: (root) => root.getByRole('slider') },
  { field: 'switch', target: (root) => root.getByRole('switch'), required: 'attribute' },
  { field: 'textarea', target: (root) => root.getByRole('textbox'), required: 'attribute' },
  { field: 'tree-select', target: (root) => root.getByRole('combobox'), required: 'attribute' },
];

for (const { field, target, required, parts, invalid } of fieldStates) {
  test(`announces the hint, error, required and disabled states of ${field}`, async ({ page }) => {
    const region = page.getByRole('region', { name: 'Field states' });
    const root = region.locator(`[data-field="${field}"]`);
    const control = target(root);
    await expect(control).toHaveAccessibleName(/State/);
    await expect(control).toHaveAccessibleDescription(/Help for this field/);
    await expect(root).not.toContainText('*');

    await region.getByRole('button', { name: 'Show errors' }).click();
    await expect(control).toHaveAccessibleDescription(/Fix this field/);
    await expect(root.getByText('Fix this field')).toBeVisible();
    await expect(root.getByText('Help for this field')).toHaveCount(0);
    if (invalid !== false) {
      await expect(control).toHaveAttribute('aria-invalid', 'true');
    }

    await region.getByRole('button', { name: 'Require fields' }).click();
    if (required) {
      await expect(root.getByText('*')).toBeVisible();
    }
    if (required === 'name') {
      await expect(control).toHaveAccessibleName(/State.*\(required\)/);
    } else if (required === 'attribute') {
      await expect(control).toHaveAccessibleName(/^State [a-z]+$/);
      await expect
        .poll(() =>
          control.evaluate(
            (element) =>
              (element as HTMLInputElement).required ||
              element.getAttribute('aria-required') === 'true',
          ),
        )
        .toBe(true);
    }

    await region.getByRole('button', { name: 'Disable all' }).click();
    if (parts) {
      for (const part of await root.getByRole(parts).all()) {
        await expect(part).toBeDisabled();
      }
    } else {
      await expect(control).toBeDisabled();
    }
  });
}

test('disables NToggleButton and toggles NSwitch from its label', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Field states' });
  const toggle = region.getByRole('button', { name: 'State toggle' });
  const control = region.getByRole('switch', { name: 'State switch' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await region.getByText('State switch', { exact: true }).click();
  await expect(control).toBeChecked();
  await region.getByRole('button', { name: 'Disable all' }).click();
  await expect(toggle).toBeDisabled();
  await region.getByText('State switch', { exact: true }).click({ force: true });
  await expect(control).toBeChecked();
});

for (const field of ['autocomplete', 'multi-select']) {
  test(`closes the open list when ${field} is disabled`, async ({ page }) => {
    const region = page.getByRole('region', { name: 'Field states' });
    const root = region.locator(`[data-field="${field}"]`);
    await root.getByRole(field === 'autocomplete' ? 'combobox' : 'button').click();
    // The lists open in an overlay.
    const list = page.getByRole('listbox', {
      name: field === 'autocomplete' ? 'State autocomplete' : 'State multiple',
    });
    await expect(list).toBeVisible();
    // Keeps the focus in the field, as when the app disables it by itself.
    await region.getByRole('button', { name: 'Disable all' }).dispatchEvent('click');
    await expect(list).toHaveCount(0);
  });
}

test('marks NFileUpload as touched when the user leaves it', async ({ page }) => {
  const root = page.locator('[data-field="file-upload"]');
  const touched = root.getByLabel('State files touched');
  await root.getByRole('button', { name: 'Choose files' }).focus();
  await expect(touched).toHaveText('false');
  await page.keyboard.press('Shift+Tab');
  await expect(touched).toHaveText('true');
});

test('keeps NDatePicker limits and blocked days with the mouse and the keyboard', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Date limits' });
  const value = region.getByLabel('Visit value');
  const day = (name: string) => region.getByRole('button', { name, exact: true });
  const previous = region.getByRole('button', { name: 'Previous month' });
  const next = region.getByRole('button', { name: 'Next month' });

  // The limits are whole days: the time of `min` is ignored.
  await expect(day('Friday, January 9, 2026')).toBeDisabled();
  await expect(day('Saturday, January 10, 2026')).toBeEnabled();
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();

  await day('Saturday, January 10, 2026').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(day('Saturday, January 10, 2026')).toBeFocused();
  await page.keyboard.press('Shift+PageDown');
  await expect(day('Friday, February 20, 2026')).toBeFocused();
  await expect(day('Saturday, February 21, 2026')).toBeDisabled();
  await expect(next).toBeDisabled();

  // A blocked day can be read with the keyboard but not selected.
  const blocked = day('Tuesday, February 3, 2026');
  await expect(blocked).toHaveAttribute('aria-disabled', 'true');
  await blocked.focus();
  await page.keyboard.press('Enter');
  await blocked.click({ force: true });
  await expect(value).toHaveText('(null)');
  await blocked.press('ArrowRight');
  await expect(day('Wednesday, February 4, 2026')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(value).toHaveText('2026-02-04');

  await previous.click();
  await region.getByRole('button', { name: 'Today' }).click();
  await expect(value).toHaveText('2026-01-31');
});

test('shows the month of an NDatePicker value that is set from outside', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Initial month' });
  await expect(region.getByRole('grid', { name: 'May 2027' })).toBeVisible();
  await region.getByRole('button', { name: 'Next month' }).click();
  await expect(region.getByRole('grid', { name: 'June 2027' })).toBeVisible();
  await region.getByRole('button', { name: 'Move launch' }).click();
  await expect(region.getByRole('grid', { name: 'September 2028' })).toBeVisible();
});

test('opens the NDatePicker popup, selects a day and returns the focus', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Date fields' });
  const field = region.getByRole('combobox', { name: 'Delivery day' });
  const calendar = page.getByRole('dialog', { name: 'Delivery day' });
  const value = region.getByLabel('Delivery day value');
  const touched = region.getByLabel('Delivery day touched');
  const clear = region.getByRole('button', { name: 'Clear selection' });
  await expect(field).toHaveText('Pick a day');
  await expect(field).toHaveAccessibleDescription('Weekdays only');
  await expect(clear).toHaveCount(0);

  await field.click();
  await expect(field).toHaveAttribute('aria-expanded', 'true');
  const today = calendar.getByRole('button', { name: 'Saturday, January 31, 2026' });
  await expect(today).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(calendar).toBeVisible();
  await expect(calendar.getByRole('button', { name: 'Today' })).toBeDisabled();
  // Tab stays inside the calendar.
  await calendar.getByRole('button', { name: 'Apply' }).press('Tab');
  await expect(calendar.getByRole('button', { name: 'Previous month' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(calendar).toHaveCount(0);
  await expect(field).toBeFocused();

  await field.press('ArrowDown');
  await expect(today).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(calendar.getByRole('button', { name: 'Sunday, February 1, 2026' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(calendar.getByRole('button', { name: 'Monday, February 2, 2026' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(calendar).toHaveCount(0);
  await expect(field).toBeFocused();
  await expect(field).toHaveText('Feb 2, 2026');
  await expect(value).toHaveText('2026-02-02');
  await expect(touched).toHaveText('false');

  await field.press('Tab');
  await expect(clear).toBeFocused();
  await expect(touched).toHaveText('false');
  await page.keyboard.press('Enter');
  await expect(field).toBeFocused();
  await expect(field).toHaveText('Pick a day');
  await expect(value).toHaveText('(null)');
  await field.press('Tab');
  await expect(touched).toHaveText('true');

  await field.click();
  await expect(calendar).toBeVisible();
  // The backdrop accepts clicks one frame after it opens.
  await expect(page.locator('.cdk-overlay-backdrop-showing')).toBeVisible();
  await page.mouse.click(2, 2);
  await expect(calendar).toHaveCount(0);
  await region.getByRole('button', { name: 'Disable delivery day' }).click();
  await expect(field).toBeDisabled();
});

test('selects a range in the NDatePicker popup from its first allowed month', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Date fields' });
  const field = region.getByRole('combobox', { name: 'Stay' });
  const calendar = page.getByRole('dialog', { name: 'Stay' });
  await expect(field).toHaveText('Select a date range');
  await field.click();
  const first = calendar.getByRole('button', { name: 'Thursday, March 5, 2026' });
  await expect(first).toBeFocused();
  await first.click();
  await expect(calendar).toBeVisible();
  await calendar.getByRole('button', { name: 'Tuesday, March 10, 2026' }).click();
  await expect(calendar).toHaveCount(0);
  await expect(field).toHaveText(/^Mar 5\s–\s10, 2026$/);
  // A required field cannot be emptied.
  await expect(region.getByRole('button', { name: 'Clear selection' })).toHaveCount(0);
});

test('closes only the NDatePicker popup with Escape inside a dialog', async ({ page }) => {
  await page.getByRole('button', { name: 'Open date dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Date dialog' });
  const field = dialog.getByRole('combobox', { name: 'Dialog day' });
  const calendar = page.getByRole('dialog', { name: 'Dialog day' });
  await field.click();
  await expect(calendar.getByRole('button', { name: 'Saturday, January 31, 2026' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(calendar).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(field).toBeFocused();
});

test('filters, groups and clears NSelect options', async ({ page }) => {
  const region = page.getByRole('region', { name: 'City select' });
  const field = region.getByRole('combobox', { name: 'Destination' });
  const panel = page.getByRole('dialog', { name: 'Destination' });
  const list = panel.getByRole('listbox', { name: 'Destination' });
  const search = panel.getByRole('combobox', { name: 'Filter items' });
  const option = (name: string) => list.getByRole('option', { name, exact: true });
  const value = region.getByLabel('Destination value');
  const touched = region.getByLabel('Destination touched');
  const clear = region.getByRole('button', { name: 'Clear selection' }).first();
  const active = async (name: string) =>
    expect(search).toHaveAttribute('aria-activedescendant', (await option(name).getAttribute('id'))!);

  await expect(field).toHaveAttribute('aria-haspopup', 'dialog');
  await field.click();
  await expect(search).toBeFocused();
  await expect(field).toHaveAttribute('aria-controls', (await panel.getAttribute('id'))!);
  // Options without a group go first, and each group keeps its own order.
  await expect(list.getByRole('option')).toHaveText([
    'Choose a city', 'Anywhere', 'Bogotá', 'Medellín', 'Madrid', 'Málaga',
  ]);
  await expect(list.getByRole('group', { name: 'Colombia' }).getByRole('option')).toHaveCount(2);

  // Arrows follow the visible order and skip disabled options.
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await active('Bogotá');
  await page.keyboard.press('ArrowDown');
  await active('Madrid');

  // The search ignores case and accents, and hides the empty groups.
  await search.pressSequentially('MALA');
  await expect(list.getByRole('option')).toHaveText(['Málaga']);
  await expect(list.getByRole('group', { name: 'Colombia' })).toHaveCount(0);
  await active('Málaga');
  await page.keyboard.press('Space');
  await expect(search).toHaveValue('MALA ');
  await expect(panel).toBeVisible();
  await search.fill('zzz');
  await expect(panel.getByRole('status')).toHaveText('No matching items');
  await expect(search).not.toHaveAttribute('aria-activedescendant');
  await page.keyboard.press('Enter');
  await expect(panel).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(field).toBeFocused();
  await expect(touched).toHaveText('false');

  // Typing on the closed field starts the search.
  await page.keyboard.press('m');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('m');
  await expect(list.getByRole('option')).toHaveText(['Medellín', 'Madrid', 'Málaga']);
  await page.keyboard.press('a');
  await expect(search).toHaveValue('ma');
  await page.keyboard.press('Enter');
  await expect(panel).toHaveCount(0);
  await expect(field).toBeFocused();
  await expect(field).toHaveText('Madrid');
  await expect(value).toHaveText('madrid');
  await expect(touched).toHaveText('false');

  // The search starts empty again, and a heading does not close the list.
  await field.click();
  await expect(search).toHaveValue('');
  await active('Madrid');
  await list.getByText('Spain', { exact: true }).click();
  await expect(search).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(panel).toHaveCount(0);
  await expect(clear).toBeFocused();
  await expect(touched).toHaveText('false');
  await page.keyboard.press('Enter');
  await expect(field).toBeFocused();
  await expect(field).toHaveText('Choose a city');
  await expect(value).toHaveText('(empty)');
  await expect(region.getByLabel('Destination edits')).toHaveText('2');

  await field.click();
  await option('Bogotá').click();
  await expect(field).toBeFocused();
  await expect(value).toHaveText('bogotá');
  await expect(touched).toHaveText('false');
  await page.keyboard.press('Shift+Tab');
  await expect(touched).toHaveText('true');
});

test('clears an NSelect without placeholder outside a form', async ({ page }) => {
  const region = page.getByRole('region', { name: 'City select' });
  const field = region.getByRole('combobox', { name: 'Origin' });
  await expect(field).toHaveText('Madrid');
  await region.getByRole('button', { name: 'Clear selection' }).click();
  await expect(field).toHaveText('');
  await expect(field).toBeFocused();
  await expect(region.getByRole('button', { name: 'Clear selection' })).toHaveCount(0);
});

test('filters, groups and clears NMultiSelect options', async ({ page }) => {
  const region = page.getByRole('region', { name: 'City multi-select' });
  const trigger = region.getByRole('button', { name: /^Stops/ });
  const panel = page.getByRole('dialog', { name: 'Stops' });
  const list = panel.getByRole('listbox', { name: 'Stops' });
  const search = panel.getByRole('textbox', { name: 'Filter items' });
  const option = (name: string) => list.getByRole('option', { name, exact: true });
  const value = region.getByLabel('Stops value');

  await trigger.click();
  await expect(search).toBeFocused();
  await expect(list.getByRole('option')).toHaveText([
    'Anywhere', 'Bogotá', 'Medellín', 'Madrid', 'Málaga',
  ]);
  await expect(list.getByRole('group', { name: 'Spain' }).getByRole('option')).toHaveText(['Madrid', 'Málaga']);

  await search.pressSequentially('me');
  await expect(list.getByRole('option')).toHaveText(['Medellín']);
  await page.keyboard.press('ArrowDown');
  await expect(option('Medellín')).toBeFocused();
  await page.keyboard.press('Space');
  await expect(value).toHaveText('Medellín');
  await page.keyboard.press('ArrowUp');
  await expect(search).toBeFocused();

  // Hidden options stay selected.
  await search.fill('mad');
  await option('Madrid').click();
  await expect(value).toHaveText('Medellín, Madrid');
  await search.fill('zzz');
  await expect(panel.getByRole('status')).toHaveText('No matching items');
  await page.keyboard.press('ArrowDown');
  await expect(search).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(option('Málaga')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await page.keyboard.press('Shift+Tab');
  await expect(trigger).toBeFocused();
  await expect(panel).toHaveCount(0);

  const clear = region.getByRole('button', { name: 'Clear selection' });
  await clear.click();
  await expect(value).toHaveText('(empty)');
  await expect(trigger).toBeFocused();
  await expect(panel).toHaveCount(0);
  await expect(clear).toHaveCount(0);
});

test('opens links from every menu', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Menu links' });
  const log = region.getByLabel('Menu log');

  const bar = region.locator('n-menubar');
  await expect(bar.getByRole('separator')).toHaveCount(1);
  await expect(bar.getByRole('menuitem')).toHaveCount(2);
  await bar.getByRole('menuitem', { name: 'More' }).click();
  const guide = bar.getByRole('menuitem', { name: 'Guide New' });
  await expect(guide).toHaveAttribute('href', '#guide');
  await expect(guide).toHaveAttribute('target', '_blank');
  await expect(bar.getByRole('menuitem', { name: 'Closed' })).toBeDisabled();
  // A click on an empty part of the page closes the submenu.
  await region.getByText('Empty space').click();
  await expect(guide).toHaveCount(0);
  await bar.getByRole('menuitem', { name: 'More' }).press('ArrowDown');
  await expect(guide).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#local$/);
  await expect(log).toHaveText('Local');

  const mega = region.locator('n-mega-menu');
  await mega.getByRole('menuitem', { name: 'Products' }).click();
  await expect(mega.getByRole('menuitem', { name: 'Hosting' })).toHaveAttribute('target', '_blank');
  await expect(mega.getByRole('separator')).toHaveCount(1);
  await region.getByText('Empty space').click();
  await expect(mega.getByRole('menuitem', { name: 'Hosting' })).toHaveCount(0);
  await mega.getByRole('menuitem', { name: 'Pricing' }).click();
  await expect(page).toHaveURL(/#pricing$/);
  await mega.getByRole('menuitem', { name: 'Contact' }).click();
  await expect(log).toHaveText('Local | Pricing | Contact');

  const dock = region.locator('n-dock');
  await expect(dock.getByRole('menuitem')).toHaveCount(2);
  await dock.getByRole('menuitem', { name: 'Mail, 3' }).click();
  await expect(page).toHaveURL(/#mail$/);

  await region.getByRole('button', { name: 'Open link menu' }).click();
  const context = page.getByRole('menu', { name: 'Link menu' });
  await expect(context.getByRole('menuitem', { name: 'Home' })).toHaveAttribute('href', '#home');
  await expect(context.getByRole('menuitem', { name: 'More' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(context.getByRole('menuitem', { name: 'Guide New' })).toBeFocused();
  await expect(context.getByRole('menuitem', { name: 'Guide New' })).toHaveAttribute('href', '#guide');
  await page.keyboard.press('Escape');
  await expect(context.getByRole('menuitem', { name: 'More' })).toBeFocused();
  await expect(context.getByRole('menuitem', { name: 'More' })).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Escape');
  await expect(context).toHaveCount(0);
});

test('reports when the NTieredMenu popup opens and closes', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Menu links' });
  const log = region.getByLabel('Menu log');
  const menu = page.getByRole('menu', { name: 'Tiered links' });
  await region.getByRole('button', { name: 'Open tiered links' }).click();
  await expect(log).toHaveText('opened');
  await menu.getByRole('menuitem', { name: 'More' }).hover();
  const guide = page.getByRole('menuitem', { name: 'Guide New' });
  await expect(guide).toHaveAttribute('href', '#guide');
  // An entry without submenu closes the one of its neighbor.
  await menu.getByRole('menuitem', { name: 'Home' }).hover();
  await expect(guide).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(log).toHaveText('opened | closed');
});

test('only emits NPaginator changes when the page changes', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Paged results' });
  const pages = region.getByRole('navigation', { name: 'Short list' });
  const changes = region.getByLabel('Page changes');
  const jump = pages.getByLabel('Jump to page number');

  // The current page size is always an option.
  await expect(pages.getByRole('option')).toHaveText(['10', '15', '20']);
  await expect(pages.getByRole('combobox')).toHaveValue('15');

  await jump.focus();
  await jump.press('Tab');
  await pages.getByRole('button', { name: 'Page 1', exact: true }).click();
  await pages.getByRole('button', { name: 'Previous page' }).click({ force: true });
  await expect(changes).toHaveText('0');

  await jump.fill('6');
  await jump.press('Enter');
  await jump.press('Tab');
  await expect(changes).toHaveText('1');
  await jump.fill('99');
  await jump.press('Enter');
  await expect(jump).toHaveValue('7');
  await jump.fill('');
  await jump.press('Enter');
  await expect(jump).toHaveValue('7');
  await expect(changes).toHaveText('2');

  // The button keeps the focus when it reaches the first page.
  const first = pages.getByRole('button', { name: 'First page' });
  await first.click();
  await expect(first).toBeFocused();
  await expect(first).toBeDisabled();

  await pages.getByRole('button', { name: 'Last page' }).click();
  await expect(pages.getByText('91–100 of 100')).toBeVisible();
  await region.getByRole('button', { name: 'Shorten list' }).click();
  await expect(pages.getByText('16–20 of 20')).toBeVisible();
});

test('expands, sorts and selects NTreeTable rows that arrive later', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Late rows' });
  const selected = region.getByLabel('Selected rows');
  const names = region.locator('.n-tree-table__primary-val');
  const load = region.getByRole('button', { name: 'Load rows' });
  await load.click();
  await expect(names).toHaveText(['Docs', 'Intro', 'Media', 'System']);

  await region.getByRole('button', { name: 'Date' }).click();
  await expect(names).toHaveText(['System', 'Media', 'Docs', 'Intro']);

  // New data keeps what the user collapsed.
  await region.getByRole('button', { name: 'Collapse Docs' }).click();
  await load.click();
  await expect(region.getByRole('button', { name: 'Expand Docs' })).toBeVisible();
  await region.getByRole('button', { name: 'Expand Docs' }).click();

  await region.getByRole('checkbox', { name: 'Select Intro' }).check();
  await expect(region.getByRole('checkbox', { name: 'Select System' })).toBeDisabled();
  await region.getByRole('textbox').fill('media');
  const all = region.getByRole('checkbox', { name: 'Select all visible rows' });
  await all.check();
  await expect(selected).toHaveText('r2,r3');
  await all.uncheck();
  await expect(selected).toHaveText('r2');
});

test('binds the selection of NOrderList', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Order selection' });
  const option = (name: string) => region.getByRole('option', { name });
  await expect(option('Build')).toHaveAttribute('aria-selected', 'true');
  await option('Plan').click();
  await expect(region.getByLabel('Selected steps')).toHaveText('Plan');
});

test('changes the NCarousel slides with the window width', async ({ page }) => {
  const carousel = page
    .getByRole('region', { name: 'Responsive media' })
    .getByRole('region', { name: 'Responsive slides' });
  const counter = carousel.locator('.n-carousel__counter');
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(counter).toHaveText('1 / 4');
  await page.setViewportSize({ width: 800, height: 800 });
  await expect(counter).toHaveText('1 / 5');
  await page.setViewportSize({ width: 500, height: 800 });
  await expect(counter).toHaveText('1 / 6');
  await carousel.press('ArrowLeft');
  for (let slide = 2; slide <= 6; slide++) {
    await carousel.press('ArrowRight');
    await expect(counter).toHaveText(`${slide} / 6`);
  }
  // With more slides at once there are fewer pages.
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(counter).toHaveText('4 / 4');
  await carousel.press('ArrowLeft');
  await expect(counter).toHaveText('3 / 4');
});

test('accepts boolean inputs as attributes and offers the current NTable page size', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Attribute options' });
  const size = region.getByRole('combobox');
  await expect(size.getByRole('option')).toHaveCount(4);
  await expect(size).toHaveValue('15');
  await expect(region.locator('tbody tr')).toHaveCount(15);
  await size.selectOption('25');
  await expect(region.locator('tbody tr')).toHaveCount(25);
  await expect(size).toHaveValue('25');
});

test('reports when NPopover opens and closes', async ({ page }) => {
  const region = page.getByRole('region', { name: 'Attribute options' });
  const log = region.getByLabel('Popover log');
  await region.getByRole('button', { name: 'Open info' }).click();
  await expect(log).toHaveText('opened');
  await page.keyboard.press('Escape');
  await expect(log).toHaveText('closed');
});
