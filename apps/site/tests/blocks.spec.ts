import { expect, type Page, test } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Tests the copy-paste blocks in the app that the site shows in an iframe.
// Run them with `nx run site:test-blocks`, which builds that app first.
const site = fileURLToPath(new URL('..', import.meta.url));
const templates = resolve(site, '../../templates/blocks');
const blocks = readdirSync(templates).filter((name) => name !== 'shared');
const origin = 'http://blocks.test';
// The axe version that the Storybook accessibility panel uses.
const axe = createRequire(
  createRequire(import.meta.url).resolve('@storybook/addon-a11y/package.json'),
).resolve('axe-core');

const errors = new WeakMap<Page, string[]>();

/** With `fail`, the first call to the backend of the demo is rejected. */
async function open(
  page: Page,
  block: string,
  { theme = 'dark', fail = false } = {},
) {
  const found: string[] = [];
  errors.set(page, found);
  page.on('pageerror', (error) => found.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') found.push(message.text());
  });
  await page.addInitScript((value) => {
    localStorage.setItem('neural-site-theme', value);
  }, theme);
  await page.route(`${origin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: join(
        site,
        'public/_block-preview',
        path === '/' ? 'index.html' : path,
      ),
    });
  });
  await page.goto(`${origin}/?block=${block}${fail ? '&fail' : ''}`);
  await expect(page.locator('demo-block-preview > *').first()).toBeVisible();
}

test.afterEach(({ page }) => {
  expect(errors.get(page) ?? []).toEqual([]);
});

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true });
const field = (page: Page, name: string) =>
  page.getByRole('textbox', { name, exact: true });
/** One of the choices of an `n-select-button`. */
const choice = (page: Page, group: string, name: string | RegExp) =>
  page.getByRole('group', { name: group }).getByRole('button', { name });
const title = (page: Page) => page.getByRole('heading', { level: 1 });

for (const block of blocks) {
  test(`${block} is accessible and fits`, async ({ page }) => {
    for (const [theme, width] of [
      ['dark', 1100],
      ['light', 1100],
      ['dark', 360],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await open(page, block, { theme });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      expect(overflow, `${theme} ${width}`).toBeLessThanOrEqual(0);
      await page.addScriptTag({ path: axe });
      const problems = await page.evaluate(async () => {
        const { axe } = globalThis as unknown as {
          axe: {
            run(
              root: Document,
              options: object,
            ): Promise<{
              violations: { id: string; nodes: { html: string }[] }[];
            }>;
          };
        };
        const result = await axe.run(document, {
          runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
        });
        return result.violations.map(
          ({ id, nodes }) => `${id}: ${nodes[0]?.html.slice(0, 200)}`,
        );
      });
      expect(problems, `${theme} ${width}`).toEqual([]);
      await page.unrouteAll();
    }
  });
}

test.describe('application', () => {
  test('app-shell keeps the names when the sidebar is small', async ({
    page,
  }) => {
    await open(page, 'app-shell');
    await button(page, 'Collapse sidebar').click();
    await expect(button(page, 'Expand sidebar')).toBeFocused();
    const analytics = page.getByRole('button', { name: /^Analytics/ });
    await analytics.click();
    await expect(analytics).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(
      'Analytics',
    );
  });

  test('confirm-modal asks for the name and keeps the error', async ({
    page,
  }) => {
    await open(page, 'confirm-modal', { fail: true });
    await button(page, 'Delete neural-prod').click();
    const dialog = page.getByRole('dialog');
    const confirm = dialog.getByRole('button', { name: 'Delete permanently' });
    await expect(confirm).toBeDisabled();
    await dialog.getByRole('textbox').fill('neural-prod');
    await confirm.click();
    await expect(dialog.getByRole('alert')).toBeVisible();
    await confirm.click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('neural-prod was deleted.')).toBeVisible();
    await expect(title(page)).toBeFocused();
  });

  test('settings compares the draft with what is saved', async ({ page }) => {
    await open(page, 'settings');
    const save = button(page, 'Save changes');
    const name = field(page, 'Workspace name');
    const before = await name.inputValue();
    await expect(save).toBeDisabled();
    await name.fill('');
    await expect(page.getByText('Enter a name.')).toBeVisible();
    await expect(save).toBeDisabled();
    await name.fill(before);
    await expect(page.getByText('Unsaved changes')).toBeHidden();
    await name.fill('Orbit');
    await save.click();
    await expect(page.getByText('Saved settings · Orbit')).toBeVisible();
    await expect(save).toBeDisabled();
  });

  test('command-palette works with the keyboard', async ({ page }) => {
    await open(page, 'command-palette');
    const search = page.getByRole('combobox');
    await search.fill('theme');
    await search.press('Enter');
    await expect(button(page, 'Back from Switch color theme…')).toBeVisible();
    await expect(search).toBeFocused();
    await search.press('Backspace');
    await search.fill('@');
    await expect(page.getByRole('option')).toHaveCount(2);
    await search.press('ArrowDown');
    await search.press('Enter');
    await expect(
      page.getByText('Executed · Message Sofia Rocha'),
    ).toBeVisible();
  });

  test('inbox moves the focus when a notice goes away', async ({ page }) => {
    await open(page, 'inbox');
    await button(page, 'Archive: Shared the new checkout prototype.').click();
    await expect(title(page)).toBeFocused();
    await page.getByRole('tab', { name: 'Archive' }).click();
    await button(page, 'Restore: Shared the new checkout prototype.').click();
    await page.getByRole('tab', { name: 'Inbox' }).click();
    await expect(
      page.getByText('Shared the new checkout prototype.'),
    ).toBeVisible();
  });

  test('directory keeps the team while the search changes', async ({
    page,
  }) => {
    await open(page, 'directory');
    await button(page, 'Add Kai Ito').click();
    await page.getByRole('searchbox').fill('design');
    await expect(page.getByRole('listitem')).toHaveCount(1);
    await button(page, 'Add Sofia Rocha').click();
    await button(page, 'Confirm team').click();
    await expect(
      page.getByText('Confirmed team · Kai Ito, Sofia Rocha'),
    ).toBeVisible();
  });

  test('library names each image and goes back', async ({ page }) => {
    await open(page, 'library');
    await button(page, 'Open Landscapes').click();
    await expect(title(page)).toBeFocused();
    await button(page, 'Use image: Yosemite').click();
    await expect(page.getByText('Selected image · Yosemite')).toBeVisible();
    await button(page, 'Library').click();
    await expect(title(page)).toHaveText('Asset library');
  });

  test('onboarding-checklist counts the steps', async ({ page }) => {
    await open(page, 'onboarding-checklist');
    const pending = page.getByRole('button', { name: /^(?!Undo).+: / });
    // Wait for each step: a second click on the same button would undo it.
    for (let left = await pending.count(); left > 0; left--) {
      await pending.first().click();
      await expect(pending).toHaveCount(left - 1);
    }
    await expect(page.getByText(/^Setup complete/)).toBeVisible();
    await expect(page.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '100',
    );
  });

  test('sign-in shows its errors in the fields', async ({ page }) => {
    await open(page, 'sign-in');
    await button(page, 'Sign in').click();
    await expect(page.getByLabel('Email address')).toBeFocused();
    await page.getByLabel('Email address').fill('demo@example.com');
    await page
      .locator('input[name=password], input[type=password]')
      .first()
      .fill('wrong');
    await button(page, 'Sign in').click();
    await expect(page.getByRole('alert')).toBeVisible();
    await button(page, 'Forgot password?').click();
    await expect(title(page)).toHaveText('Reset your password');
    await expect(title(page)).toBeFocused();
    await button(page, 'Send reset link').click();
    await expect(title(page)).toHaveText('Check your inbox');
  });

  test('sign-up reviews the details before it sends them', async ({ page }) => {
    await open(page, 'sign-up');
    await page.getByLabel('Full name').fill('Ana Ruiz');
    await page.getByLabel('Email address').fill('ana@example.com');
    await page.locator('input[type=password]').fill('long-enough-1');
    await button(page, 'Review details').click();
    await expect(page.getByRole('checkbox')).toBeFocused();
    await page.getByRole('checkbox').check();
    await button(page, 'Review details').click();
    await expect(title(page)).toHaveText('Review your details');
    await button(page, 'Create account').click();
    await expect(title(page)).toHaveText('Check your inbox');
    await expect(title(page)).toBeFocused();
  });

  test('api-keys creates, copies and revokes a key', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page, 'api-keys', { fail: true });
    await field(page, 'Name').fill('Nightly build');
    await button(page, 'Create key').click();
    await expect(page.getByRole('alert')).toBeVisible();
    await button(page, 'Create key').click();
    const secret = page.getByText(/^nk_demo_.+_real_key$/);
    await expect(secret).toBeVisible();
    await button(page, 'Done').click();
    await expect(secret).toBeHidden();

    await button(page, 'Revoke Nightly build').click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('Revoke Nightly build?');
    await dialog.getByRole('button', { name: 'Revoke key' }).click();
    await expect(button(page, 'Revoke Nightly build')).toBeHidden();
    await expect(title(page)).toBeFocused();
  });

  test('billing-page asks before it changes the plan', async ({ page }) => {
    await open(page, 'billing-page', { fail: true });
    const plan = (name: string) => choice(page, 'Plan', name);
    await plan('Starter').click();
    await expect(page.getByText(/Free 6 to choose this plan/)).toBeVisible();
    await expect(button(page, 'Change to Starter')).toBeHidden();
    await button(page, 'Keep Pro').click();
    await expect(plan('Pro')).toHaveAttribute('aria-pressed', 'true');

    await plan('Enterprise').click();
    await button(page, 'Change to Enterprise').click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Pro plan' })).toBeVisible();
    await button(page, 'Change to Enterprise').click();
    await expect(
      page.getByRole('heading', { name: 'Enterprise plan' }),
    ).toBeVisible();
    await expect(title(page)).toBeFocused();
  });

  test('data-table sorts, selects and acts on what it shows', async ({
    page,
  }) => {
    await open(page, 'data-table');
    const latency = page.getByRole('columnheader', { name: 'Latency' });
    await latency.getByRole('button').click();
    const first = await latency.getAttribute('aria-sort');
    await latency.getByRole('button').click();
    await expect(latency).not.toHaveAttribute('aria-sort', first ?? '');
    await page.getByRole('checkbox', { name: 'Select all' }).check();
    await expect(page.getByText('4 selected')).toBeVisible();
    await page.getByRole('searchbox').fill('edge-gateway');
    await expect(page.getByText('1 selected')).toBeVisible();
    await button(page, 'Restart').click();
    await expect(page.getByText('Bulk restart · 1 services')).toBeVisible();
  });

  test('kanban-board moves tasks with the mouse and the keyboard', async ({
    page,
  }) => {
    await open(page, 'kanban-board');
    const column = (name: string) => page.getByRole('region', { name });
    const task = 'Audit SSR hydration on pricing routes';
    await button(page, `Move to In progress: ${task}`).press('Enter');
    await expect(column('In progress')).toContainText(task);
    await expect(button(page, `Move to Done: ${task}`)).toBeFocused();

    const card = page.locator('[data-task=kt-2]');
    const from = await card.boundingBox();
    const to = await column('Done').getByRole('list').boundingBox();
    if (!from || !to) throw new Error('The board has no box');
    await page.mouse.move(from.x + 40, from.y + 40);
    await page.mouse.down();
    await page.mouse.move(from.x + 60, from.y + 60, { steps: 3 });
    await page.mouse.move(to.x + 40, to.y + 30, { steps: 8 });
    await page.mouse.up();
    await expect(column('Done').locator('[data-task=kt-2]')).toBeVisible();

    await field(page, 'New task').fill('Write the release notes');
    await field(page, 'New task').press('Enter');
    await expect(column('Backlog')).toContainText('Write the release notes');
  });

  test('analytics changes the period', async ({ page }) => {
    await open(page, 'analytics');
    const revenue = page.locator('n-stat-card', { hasText: 'Revenue' });
    const before = await revenue.textContent();
    await choice(page, 'Period', /^30/).click();
    await expect(page.getByRole('status').first()).toContainText('Last 30');
    await expect(revenue).not.toHaveText(before ?? '');
  });
});

test.describe('AI', () => {
  test('ai-chat answers, tries again after an error and stops', async ({
    page,
  }) => {
    await open(page, 'ai-chat', { fail: true });
    const log = page.getByRole('log');
    await field(page, 'Message').fill('Is this ready for SSR?');
    await field(page, 'Message').press('Enter');
    await expect(page.getByRole('alert')).toBeVisible();
    await button(page, 'Try again').click();
    await expect(log).toContainText('do it in afterNextRender()');
    await expect(log.getByText('Is this ready for SSR?')).toHaveCount(1);

    await button(page, 'Refactor inputs to signals').click();
    await button(page, 'Stop').click();
    await expect(log.getByText(/is writing/)).toBeHidden();
    await button(page, 'New chat').click();
    await expect(page.getByText('Start a conversation')).toBeVisible();
  });

  test('voice-composer writes what it hears', async ({ page }) => {
    await open(page, 'voice-composer');
    await button(page, 'Start dictation').click();
    await button(page, 'Stop dictation').click();
    await expect(field(page, 'Prompt')).toHaveValue(
      'Check our routes for hydration errors',
    );
    await button(page, 'Send').click();
    await expect(
      page.getByText(/^Dispatched .+ hydration errors$/),
    ).toBeVisible();
  });

  test('agent-trace shows a step and replays the run', async ({ page }) => {
    await open(page, 'agent-trace');
    const step = page.getByRole('button', { name: /edit_file/ });
    await step.click();
    await expect(step).toHaveAttribute('aria-current', 'step');
    await expect(
      page.getByRole('region', { name: 'Step details' }),
    ).toContainText('edit_file');
    await button(page, 'Replay').click();
    await expect(
      page.getByRole('button', { name: /Plan refactor/ }),
    ).toHaveAttribute('aria-current', 'step');
    await button(page, 'Stop').click();
    await expect(button(page, 'Replay')).toBeVisible();
  });

  test('mcp-tools changes the servers and their policy', async ({ page }) => {
    await open(page, 'mcp-tools');
    const deployer = page.getByRole('switch', { name: 'Use edge-deployer' });
    await deployer.click();
    await expect(deployer).toBeChecked();
    await expect(page.getByText(/^\s*3 servers/)).toBeVisible();
    await page.getByRole('button', { name: /postgres-readonly/ }).click();
    await choice(page, 'Before it runs a tool', /./).last().click();
    await expect(page.getByText(/^Updated policy · mcp-db/)).toBeVisible();
  });

  test('prompt-playground asks for the missing variables', async ({ page }) => {
    await open(page, 'prompt-playground');
    const template = field(page, 'Prompt template');
    await template.fill('Explain {{topic}} to a {{reader}}');
    await expect(button(page, 'Run prompt')).toBeDisabled();
    await field(page, 'topic').fill('signals');
    await field(page, 'reader').fill('beginner');
    await button(page, 'Run prompt').click();
    await expect(page.getByRole('region', { name: 'Response' })).toContainText(
      'Explain signals to a beginner',
    );
    await expect(page.getByText(/^Completed run on/)).toBeVisible();
  });

  test('rag-sources only finds text in the active sources', async ({
    page,
  }) => {
    await open(page, 'rag-sources', { fail: true });
    const hits = page.locator('.chunk-card');
    const tokens = hits.getByText('Design Tokens Guide.css', { exact: true });
    await expect(tokens).toHaveCount(1);
    await page.getByRole('switch', { name: /Design Tokens/ }).click();
    await expect(tokens).toHaveCount(0);

    const again = button(page, 'Index again: Architecture RFC.pdf');
    const row = page.getByRole('listitem').filter({ hasText: 'RFC.pdf' });
    await again.click();
    await expect(row).toContainText('Failed');
    await again.click();
    await expect(row).toContainText('Indexed');
  });

  test('eval-scorecard separates failures from regressions', async ({
    page,
  }) => {
    await open(page, 'eval-scorecard');
    await choice(page, 'Show', 'Regressed').click();
    const row = page.getByRole('listitem');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('EV-104');
    const note = button(page, 'Note: EV-104');
    await note.click();
    await expect(note).toHaveAttribute('aria-expanded', 'true');
  });
});

test.describe('marketing', () => {
  test('hero shows the chosen highlight', async ({ page }) => {
    await open(page, 'hero');
    const heading = page.getByRole('heading', { level: 2 });
    const before = await heading.textContent();
    await choice(page, 'Highlights', 'Tokens').click();
    await expect(heading).not.toHaveText(before ?? '');
    await button(page, 'See the demos').click();
    await expect(page.locator('n-message')).toHaveText('See the demos');
  });

  test('features filters and opens a card', async ({ page }) => {
    await open(page, 'features');
    await choice(page, 'Category', 'DX').click();
    const cards = page.getByRole('listitem');
    await expect(cards).toHaveCount(2);
    // The whole card can be pressed, and its name is only the title.
    await cards.first().click({ position: { x: 20, y: 90 } });
    await expect(
      page.getByText('Selected capability · Standalone Angular 22'),
    ).toBeVisible();
  });

  test('pricing clears the choice when the price changes', async ({ page }) => {
    await open(page, 'pricing');
    const pro = page.getByRole('button', { name: /^Pro: / });
    await pro.click();
    await expect(pro).toHaveAccessibleName('Pro: Selected');
    await expect(
      page.getByText('Selected Pro (annual) · $31/mo'),
    ).toBeVisible();
    await choice(page, 'Billing', 'Monthly').click();
    await expect(pro).not.toHaveAccessibleName('Pro: Selected');
  });

  test('testimonials filters the quotes', async ({ page }) => {
    await open(page, 'testimonials');
    await choice(page, 'Customers', 'Startups').click();
    await expect(page.getByRole('blockquote')).toHaveCount(1);
  });

  test('comparison-table says yes and no in words', async ({ page }) => {
    await open(page, 'comparison-table');
    const rows = page.getByRole('row');
    await expect(rows.nth(1).getByRole('cell').first()).toHaveText(/Yes/);
    await page.getByRole('switch', { name: 'Differences only' }).click();
    await expect(page.getByText('5 of 6 features')).toBeVisible();
    await expect(rows).toHaveCount(6);
  });

  test('launch-landing checks and saves the email', async ({ page }) => {
    await open(page, 'launch-landing', { fail: true });
    const email = field(page, 'Email');
    await email.fill('ana@');
    await email.press('Enter');
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(email).toBeFocused();
    await email.fill('ana@example.com');
    await email.press('Enter');
    await expect(page.getByText('It did not work.')).toBeVisible();
    await email.press('Enter');
    await expect(page.locator('.done')).toBeFocused();
    await expect(page.locator('.done')).toContainText('ana@example.com');

    const question = page.getByRole('button', { name: /backend APIs/ });
    await question.click();
    await expect(question).toHaveAttribute('aria-expanded', 'true');
  });
});

test.describe('store', () => {
  test('product-grid sorts, counts and blocks what is sold out', async ({
    page,
  }) => {
    await open(page, 'product-grid');
    const names = page.getByRole('heading', { level: 2 });
    await page.getByLabel('Sort by').selectOption('Lowest price');
    await expect(names.first()).toHaveText('Graphite Desk Mat');
    await expect(
      button(page, 'Low-Profile Switches (90) is sold out'),
    ).toBeDisabled();
    await button(page, 'Add Graphite Desk Mat').click();
    await button(page, 'Add Graphite Desk Mat, 1 in bag').click();
    await expect(page.getByText('2 in your bag')).toBeVisible();
  });

  test('product-detail never offers more than the stock', async ({ page }) => {
    await open(page, 'product-detail');
    await choice(page, 'Finish', 'Silver').click();
    const more = button(page, 'One more');
    for (let i = 0; i < 7; i++) await more.click();
    await expect(more).toBeDisabled();
    await expect(page.getByRole('status').first()).toContainText('In stock');
    await button(page, /^Add to cart · \$1,432/).click();
    await expect(page.getByText('Added 8× Silver')).toBeVisible();
    // The other edition is sold out.
    await choice(page, 'Edition', 'Pro Bundle').click();
    await expect(page.getByRole('status').first()).toContainText('Sold out');
    await expect(page.locator('output')).toHaveText('1');
    await expect(button(page, 'Add to cart')).toBeDisabled();
    const save = button(page, 'Save for later');
    await save.click();
    await expect(save).toHaveAttribute('aria-pressed', 'true');
  });

  test('cart adds up and checks the promo code', async ({ page }) => {
    await open(page, 'cart');
    const total = page.locator('.is-total dd');
    await expect(total).toHaveText('$221.40');
    const mat = page.getByRole('group', {
      name: 'Quantity of Studio Desk Mat',
    });
    await mat.getByRole('button', { name: 'One less' }).click();
    await expect(mat.getByRole('button', { name: 'One less' })).toBeDisabled();

    await field(page, 'Promo code').fill('nothing');
    await button(page, 'Apply').click();
    await expect(page.getByText('This code is not valid.')).toBeVisible();
    await expect(field(page, 'Promo code')).toBeFocused();
    await field(page, 'Promo code').fill('neural20');
    await button(page, 'Apply').click();
    // 167 less 20%, 12 of shipping under 150, and 8% of tax.
    await expect(total).toHaveText('$156.29');
    await expect(page.getByText(/16\.40 more for free/)).toBeVisible();

    await button(page, 'Remove Studio Desk Mat').click();
    await expect(title(page)).toBeFocused();
    await button(page, 'Remove Neural Mechanical Keyboard').click();
    await expect(page.getByText('Your cart is empty')).toBeVisible();
  });

  test('checkout checks the address and places one order', async ({ page }) => {
    await open(page, 'checkout', { fail: true });
    await button(page, 'Continue').click();
    await expect(field(page, 'Full name')).toBeFocused();
    await expect(page.getByText('Enter your city.')).toBeVisible();
    await field(page, 'Full name').fill('Ana Ruiz');
    await field(page, 'Street and number').fill('Calle Mayor 1');
    await field(page, 'City').fill('Madrid');
    await page.getByRole('radio', { name: /Express/ }).check();
    await expect(page.getByText('Total: $223.00')).toBeVisible();
    await button(page, 'Continue').click();
    await expect(title(page)).toHaveText('Check your order');
    await expect(title(page)).toBeFocused();
    await button(page, 'Place order').click();
    await expect(page.getByRole('alert')).toBeVisible();
    await button(page, 'Place order').click();
    await expect(title(page)).toHaveText('Thank you, Ana Ruiz');
  });

  test('order-history shows the details of one order', async ({ page }) => {
    await open(page, 'order-history');
    const details = button(page, 'Details of ORD-9501');
    await details.click();
    await expect(details).toHaveAttribute('aria-expanded', 'true');
    await expect(
      page.getByText('There is no tracking number yet.'),
    ).toBeVisible();
    await choice(page, 'Status', 'Delivered').click();
    await button(page, 'Reorder ORD-9310').click();
    await expect(page.getByText('Reordered · ORD-9310')).toBeVisible();
  });

  test('storefront changes the collection', async ({ page }) => {
    await open(page, 'storefront');
    await page.getByRole('tab', { name: 'New arrivals' }).press('ArrowRight');
    await expect(
      page.getByRole('tabpanel', { name: 'Studio audio' }),
    ).toContainText('$229');
    await page.getByRole('button', { name: /^Add to cart: / }).click();
    await expect(page.getByText(/^Quick added · /)).toBeVisible();
  });

  test('subscription-builder adds up what it shows', async ({ page }) => {
    await open(page, 'subscription-builder');
    const price = page.locator('.summary-price');
    await expect(price).toHaveText(/\$272/);
    await button(page, 'One seat less').click();
    await expect(price).toHaveText(/\$252/);
    await page.getByRole('switch', { name: 'Add SAML SSO & SCIM' }).click();
    await expect(price).toHaveText(/\$220/);
    await choice(page, 'Billing', 'Monthly').click();
    await expect(price).toHaveText(/\$275/);
    await expect(page.getByText(/You save/)).toBeHidden();
  });
});
