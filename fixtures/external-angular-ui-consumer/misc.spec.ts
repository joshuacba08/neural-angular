import { expect, type Page, test } from '@playwright/test';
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
  page.getByRole('region', { name: 'Misc behavior' });

test('shows the initials of NAvatar when its image cannot load', async ({
  page,
}) => {
  const avatar = region(page).getByRole('img', { name: 'Éva Núñez, Away' });
  await expect(avatar).toHaveText('ÉN');
});

test('counts the avatars beyond the limit of NAvatarGroup', async ({ page }) => {
  const team = region(page).getByRole('group', { name: 'Team' });
  await expect(team.getByRole('img', { name: 'Ana Gil' })).toBeVisible();
  await expect(team.getByRole('img', { name: 'Cid Paz' })).toBeHidden();
  const more = team.getByRole('img', { name: '2 more' });
  await expect(more).toHaveText('+2');
  const first = await team.getByRole('img', { name: 'Ana Gil' }).boundingBox();
  const last = await more.boundingBox();
  expect(first!.x).toBeLessThan(last!.x);
});

test('selects and removes NChip with the keyboard', async ({ page }) => {
  const fast = region(page).getByRole('button', { name: 'Fast', exact: true });
  await expect(fast).toHaveAttribute('aria-pressed', 'false');
  await fast.press('Enter');
  await expect(fast).toHaveAttribute('aria-pressed', 'true');
  await expect(
    region(page).getByRole('status', { name: 'Fast models' }),
  ).toHaveText('true');
  await expect(
    region(page).getByRole('button', { name: 'Remove chip Beta' }),
  ).toBeVisible();
  const cheap = region(page).getByRole('button', { name: 'Cheap', exact: true });
  await cheap.press('Delete');
  await expect(cheap).toHaveCount(0);
});

test('limits and names the number of nBadge', async ({ page }) => {
  const inbox = region(page).getByRole('button', { name: 'Inbox 128 unread' });
  await expect(inbox.locator('.n-badge-notification')).toHaveText('99+');
  await expect(region(page).getByTestId('corner')).toHaveCSS(
    'position',
    'absolute',
  );
});

test('keeps NTag inside its container', async ({ page }) => {
  const frame = await region(page).getByTestId('tag-frame').boundingBox();
  const tag = await region(page)
    .getByTestId('tag-frame')
    .locator('.n-tag')
    .boundingBox();
  expect(tag!.width).toBeLessThanOrEqual(frame!.width);
});

test('returns the focus when NBlockUI stops blocking', async ({ page }) => {
  const save = region(page).getByRole('button', { name: 'Save draft' });
  await save.press('Enter');
  const blocker = region(page).locator('n-block-ui').getByRole('status');
  await expect(blocker).toHaveText('Loading');
  await expect(blocker).toHaveCount(0);
  await expect(save).toBeFocused();
});

test('closes NInplace with Escape', async ({ page }) => {
  const name = region(page).getByRole('button', { name: 'Project name' });
  await name.click();
  await region(page)
    .getByRole('textbox', { name: 'New project name' })
    .press('Escape');
  await expect(name).toBeFocused();
});

test('describes the parts of NMeterGroup and the steps of NProgress', async ({
  page,
}) => {
  const disk = region(page).getByRole('meter', { name: 'Disk' });
  await expect(disk).toHaveAttribute('aria-valuenow', '100');
  await expect(disk).toHaveAttribute(
    'aria-valuetext',
    'Files 60%, Files 70%, Free 0%',
  );
  const setup = region(page).getByRole('progressbar', { name: 'Setup' });
  await expect(setup).toHaveAttribute('aria-valuetext', '2 of 5');
  await expect(region(page).getByText('2/5')).toBeVisible();
  await expect(region(page).getByText('0%', { exact: true })).toHaveCount(0);
});

test('draws a paragraph with NSkeleton', async ({ page }) => {
  const paragraph = region(page).getByTestId('paragraph');
  await expect(paragraph.locator('span')).toHaveCount(3);
  const box = await paragraph.boundingBox();
  expect(box!.height).toBe(45);
});

test('shows how much is scrolled around NScrollTop', async ({ page }) => {
  const frame = region(page).getByTestId('scroll-frame');
  await frame.evaluate((element) =>
    element.scrollTo(0, (element.scrollHeight - element.clientHeight) / 2),
  );
  const button = frame.getByRole('button', { name: 'Back to the start' });
  await expect(button.locator('.n-scroll-top__ring')).toHaveAttribute(
    'style',
    /--n-scroll-progress: ?(49|50|51)%/,
  );
  await button.click();
  await expect(button).toHaveCount(0);
});

test('keeps the history of NTerminal after clearing it', async ({ page }) => {
  const field = region(page).getByRole('textbox', { name: 'Misc console' });
  const log = region(page).getByRole('log');
  await field.fill('deploy');
  await field.press('Enter');
  await expect(log).toContainText('deploy');
  await field.press('Control+l');
  await expect(log).not.toContainText('deploy');
  await field.press('ArrowUp');
  await expect(field).toHaveValue('deploy');
  await field.press('ArrowUp');
  await expect(field).toHaveValue('status');
});

test('keeps the text selected in NTerminal', async ({ page }) => {
  await region(page).getByText('All good').dblclick({ position: { x: 40, y: 8 } });
  expect(await page.evaluate(() => getSelection()?.toString())).toContain('good');
});

test('interrupts only for urgent NAlert messages', async ({ page }) => {
  await expect(
    region(page).getByRole('alert').filter({ hasText: 'Copy failed' }),
  ).toBeVisible();
  await expect(
    region(page).getByRole('status').filter({ hasText: 'Copy saved' }),
  ).toBeVisible();
});

test('reveals a very tall nAnimateOnScroll element', async ({ page }) => {
  const frame = region(page).getByTestId('tall-frame');
  const result = region(page).getByRole('status', { name: 'Tall block' });
  await frame.scrollIntoViewIfNeeded();
  await expect(result).toHaveText('hidden');
  await frame.evaluate((element) => element.scrollTo(0, 400));
  await expect(result).toHaveText('revealed');
});

test('returns the focus when nFocusTrap goes away', async ({ page }) => {
  const open = region(page).getByRole('button', { name: 'Open trap' });
  await open.press('Enter');
  const close = region(page).getByRole('button', { name: 'Close trap' });
  await expect(close).toBeFocused();
  await close.press('Enter');
  await expect(open).toBeFocused();
});

test('opens and closes the element of nStyleClass', async ({ page }) => {
  const trigger = region(page).getByRole('button', { name: 'More options' });
  const options = region(page).getByTestId('options');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await options.getByRole('button', { name: 'First option' }).press('Escape');
  await expect(options).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(options).toBeVisible();
  await region(page).getByText('Copy saved').click();
  await expect(options).toBeHidden();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('keeps the layout of NButton inside NFluid', async ({ page }) => {
  const button = region(page).getByTestId('wide').getByRole('button');
  await expect(button).not.toHaveCSS('display', 'block');
  const box = await button.boundingBox();
  const parent = await region(page).locator('n-fluid').boundingBox();
  expect(box!.width).toBeCloseTo(parent!.width, 0);
});

test('says the status of NAIPipelineStep', async ({ page }) => {
  const step = region(page).getByRole('listitem').filter({ hasText: 'Index files' });
  await expect(step).toContainText('Success');
  await expect(step.locator('n-icon')).toBeVisible();
});

test('shows the icons of the pack and the ones that the app adds in NIcon', async ({
  page,
}) => {
  const icons = region(page).getByTestId('icons');
  await expect(icons.locator('svg')).toHaveCount(4);
  // The first one is only visual.
  await expect(icons.locator('ng-icon[aria-hidden="true"]')).toHaveCount(1);
  for (const name of ['Delete', 'Rocket', 'Neural Hex']) {
    await expect(icons.getByRole('img', { name })).toBeVisible();
  }
  const chevron = icons.locator('svg').first();
  await expect(chevron).toHaveCSS('stroke-width', '3px');
  const size = await icons.locator('n-icon').first().boundingBox();
  const drawing = await chevron.boundingBox();
  expect(drawing!.width).toBeCloseTo(size!.width, 0);
});

test('ignores accents and repeats global patterns in NFilterService', async ({
  page,
}) => {
  await expect(
    region(page).getByRole('status', { name: 'Found city' }),
  ).toHaveText('5');
});
