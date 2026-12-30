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
  page.getByRole('region', { name: 'Expressive behavior' });

test('switches NeuralThemeService motionScheme between standard and expressive', async ({
  page,
}) => {
  const toggle = region(page).getByRole('button', {
    name: 'Toggle expressive motion',
  });
  const status = region(page).getByRole('status', {
    name: 'Active motion scheme',
  });

  await expect(status).toHaveText('standard');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');

  await toggle.click();
  await expect(status).toHaveText('expressive');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveAttribute(
    'data-n-motion',
    'expressive',
  );
  await expect(page.locator('html')).toHaveClass(/n-motion-expressive/);

  await toggle.click();
  await expect(status).toHaveText('standard');
  await expect(page.locator('html')).toHaveAttribute(
    'data-n-motion',
    'standard',
  );
  await expect(page.locator('html')).not.toHaveClass(/n-motion-expressive/);
});

test('toggles connected NButtonGroup expressive selection and NExpressiveMorphDirective', async ({
  page,
}) => {
  const group = region(page).getByRole('group', { name: 'Expressive modes' });
  const spatial = group.getByRole('button', { name: 'Spatial mode' });
  const effects = group.getByRole('button', { name: 'Effects mode' });

  await expect(spatial).toHaveAttribute('aria-pressed', 'true');
  await expect(effects).toHaveAttribute('aria-pressed', 'false');
  await effects.click();
  await expect(spatial).toHaveAttribute('aria-pressed', 'false');
  await expect(effects).toHaveAttribute('aria-pressed', 'true');

  const pin = region(page).getByRole('button', { name: 'Pin morph' });
  await expect(pin).toHaveClass(/n-expressive-morph/);
  await expect(pin).toHaveAttribute('aria-pressed', 'false');
  await pin.click();
  await expect(pin).toHaveAttribute('aria-pressed', 'true');
  await expect(pin).toHaveClass(/is-selected/);

  const disabledMorph = region(page).getByTestId('disabled-morph');
  await expect(disabledMorph).not.toHaveClass(/n-expressive-morph/);
});

test('renders NShape silhouettes, dimensions, and accessible labels', async ({
  page,
}) => {
  const emblem = region(page).getByTestId('expressive-shape');
  await expect(emblem).toHaveAttribute('data-shape', 'clover');
  await expect(
    region(page).getByRole('img', { name: 'AI emblem' }),
  ).toBeVisible();
  const emblemBox = await emblem.boundingBox();
  expect(emblemBox!.width).toBe(76);
  expect(emblemBox!.height).toBe(76);

  const custom = region(page).getByTestId('custom-size-shape');
  await expect(custom).toHaveAttribute('data-shape', 'starburst');
  const customBox = await custom.boundingBox();
  expect(customBox!.width).toBe(64);
  expect(customBox!.height).toBe(64);
});

test('exposes accessible status for NMorphLoader and clamps NWavyProgress', async ({
  page,
}) => {
  const loader = region(page).getByRole('status', { name: 'Generating tokens' });
  await expect(loader).toBeVisible();
  await expect(loader).toHaveText('Generating tokens');

  const decorative = region(page).getByTestId('decorative-loader');
  await expect(decorative).toHaveAttribute('aria-hidden', 'true');

  const determinate = region(page).getByRole('progressbar', {
    name: 'Expressive build',
  });
  await expect(determinate).toHaveAttribute('aria-valuenow', '64');
  await expect(region(page).getByText('64%')).toBeVisible();

  await region(page).getByRole('button', { name: 'Overfill progress' }).click();
  await expect(determinate).toHaveAttribute('aria-valuenow', '100');

  await region(page).getByRole('button', { name: 'Reset underflow' }).click();
  await expect(determinate).toHaveAttribute('aria-valuenow', '0');

  const indeterminate = region(page).getByRole('progressbar', {
    name: 'Streaming response',
  });
  await expect(indeterminate).not.toHaveAttribute('aria-valuenow', /.+/);
});

test('renders NFloatingToolbar and computes deterministic spring linear() curves', async ({
  page,
}) => {
  const dock = region(page).getByRole('toolbar', { name: 'Expressive dock' });
  await expect(dock).toHaveAttribute('aria-orientation', 'horizontal');
  await expect(dock).toHaveClass(/n-floating-toolbar-host--vibrant/);
  await expect(
    dock.getByRole('button', { name: 'Dock action' }),
  ).toHaveClass(/n-expressive-morph/);

  const summary = await region(page)
    .getByRole('status', { name: 'Spring curve summary' })
    .textContent();
  expect(summary).toMatch(/^\d+ms:1\.\d{3}:true$/);
});

/** The values that the corner of an element takes when its shape changes. */
async function cornerSteps(page: Page, name: string): Promise<number[]> {
  const button = region(page).getByRole('button', { name, exact: true });
  // Keeps the transition, because on a slow machine it can end before the test
  // reads it. The press starts one too, so the last one is the change of shape.
  const change = await button.evaluateHandle((element) => {
    const last: { transition?: Animation } = {};
    element.addEventListener('transitionrun', () => {
      last.transition =
        element.getAnimations().find(
          (animation) =>
            animation instanceof CSSTransition &&
            animation.transitionProperty === 'border-top-left-radius',
        ) ?? last.transition;
    });
    return last;
  });
  await button.click();
  await expect
    .poll(() => change.evaluate((last) => !!last.transition))
    .toBe(true);
  return button.evaluate((element, { transition }) => {
    if (!transition) {
      return [];
    }
    transition.pause();
    return Array.from({ length: 18 }, (_, index) => {
      transition.currentTime = index * 20;
      return parseFloat(getComputedStyle(element).borderTopLeftRadius);
    });
  }, change);
}

test('changes the corners without a jump to square or to a pill', async ({
  page,
}) => {
  for (const name of ['Pin morph', 'Toggle expressive motion']) {
    const steps = await cornerSteps(page, name);
    expect(steps.length, name).toBe(18);
    expect(steps[0], name).toBeGreaterThan(17);
    expect(Math.min(...steps), name).toBeGreaterThan(8);
    expect(Math.max(...steps), name).toBeLessThanOrEqual(28);
  }
});

test('draws every corner of a connected NButtonGroup and marks the selected button', async ({
  page,
}) => {
  const group = region(page).getByRole('group', { name: 'Expressive modes' });
  const style = (name: string) =>
    group.getByRole('button', { name }).evaluate((element) => {
      const { borderTopLeftRadius, borderBottomLeftRadius, borderTopRightRadius } =
        getComputedStyle(element);
      return {
        start: parseFloat(borderTopLeftRadius) + parseFloat(borderBottomLeftRadius),
        end: parseFloat(borderTopRightRadius),
        height: element.getBoundingClientRect().height,
        background: getComputedStyle(element).backgroundColor,
      };
    });

  // Corners that add up to more than the height make the browser shrink all.
  const spatial = await style('Spatial mode');
  expect(spatial.start).toBeLessThanOrEqual(spatial.height);
  expect(spatial.end).toBe(spatial.height / 2);

  const before = await style('Effects mode');
  await group.getByRole('button', { name: 'Effects mode' }).click();
  await expect
    .poll(async () => (await style('Effects mode')).background)
    .not.toBe(before.background);
  await expect.poll(async () => (await style('Spatial mode')).end).toBe(8);

  const full = region(page).getByRole('group', { name: 'Full group' });
  const widths = await full
    .getByRole('button')
    .evaluateAll((buttons) =>
      buttons.map((button) => Math.round(button.getBoundingClientRect().width)),
    );
  expect(widths[0]).toBe(widths[1]);
  expect(widths[0] + widths[1]).toBeGreaterThan(210);
});

test('says that a selected link is the current one, not that it is pressed', async ({
  page,
}) => {
  for (const name of ['Pinned link', 'Current page']) {
    const link = region(page).getByRole('link', { name });
    await expect(link).toHaveAttribute('aria-current', 'true');
    await expect(link).not.toHaveAttribute('aria-pressed', /.*/);
  }
});

test('moves through NFloatingToolbar with the arrow keys as one tab stop', async ({
  page,
}) => {
  const dock = region(page).getByRole('toolbar', { name: 'Expressive dock' });
  const button = (name: string) => dock.getByRole('button', { name });
  const unlock = region(page).getByRole('button', { name: 'Unlock dock' });

  await button('Dock action').focus();
  await page.keyboard.press('ArrowRight');
  await expect(button('Dock more')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(button('Dock action')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(button('Dock more')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(unlock).toBeFocused();

  // An action that becomes available, or a new one, joins the arrow keys.
  await page.keyboard.press('Enter');
  await expect(button('Dock lock')).toBeEnabled();
  await page.keyboard.press('Shift+Tab');
  await expect(button('Dock more')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(button('Dock extra')).toHaveAttribute('tabindex', '-1');
  await page.keyboard.press('End');
  await expect(button('Dock extra')).toBeFocused();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(button('Dock lock')).toBeFocused();

  const zoom = region(page).getByRole('toolbar', { name: 'Zoom dock' });
  await zoom.getByRole('button', { name: 'Zoom in' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(zoom.getByRole('button', { name: 'Zoom in' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(zoom.getByRole('button', { name: 'Zoom out' })).toBeFocused();
});

test('leaves the arrow keys to a text field inside NFloatingToolbar', async ({
  page,
}) => {
  const dock = region(page).getByRole('toolbar', { name: 'Search dock' });
  const field = dock.getByRole('textbox', { name: 'Find text' });
  await dock.getByRole('button', { name: 'Find' }).focus();
  await page.keyboard.press('Tab');
  await expect(field).toBeFocused();
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.type('x');
  await expect(field).toHaveValue('axb');
  await page.keyboard.press('Shift+Tab');
  await expect(dock.getByRole('button', { name: 'Find' })).toBeFocused();
});

test('keeps a long NFloatingToolbar inside its container', async ({ page }) => {
  const dock = region(page).getByRole('toolbar', { name: 'Narrow dock' });
  expect((await dock.boundingBox())!.width).toBeLessThanOrEqual(220);
  await dock.getByRole('button', { name: 'First long action' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(
    dock.getByRole('button', { name: 'Second long action' }),
  ).toBeInViewport({ ratio: 0.9 });
});

test('fills NWavyProgress up to its value with a wave of the same length', async ({
  page,
}) => {
  const share = (name: string) =>
    region(page)
      .getByRole('progressbar', { name })
      .evaluate((bar) => {
        const wave = bar.firstElementChild!;
        return {
          filled:
            wave.getBoundingClientRect().width / bar.getBoundingClientRect().width,
          length: getComputedStyle(wave).maskSize.split(' ')[0],
        };
      });

  const files = region(page).getByRole('progressbar', { name: 'Progress', exact: true });
  await expect(files).toHaveAttribute('aria-valuemax', '8');
  await expect(files).toHaveAttribute('aria-valuenow', '3');
  expect((await share('Progress')).filled).toBeCloseTo(0.375, 2);
  expect((await share('Expressive build')).filled).toBeCloseTo(0.64, 2);
  expect((await share('Progress')).length).toBe(
    (await share('Expressive build')).length,
  );
});

test('changes the shape of NMorphLoader, and only fades with reduced motion', async ({
  page,
}) => {
  const shapeAt = (time: number) =>
    region(page)
      .getByTestId('decorative-loader')
      .evaluate((loader, currentTime) => {
        const shape = loader.querySelector('.n-morph-loader__shape')!;
        const [animation] = shape.getAnimations();
        animation.pause();
        animation.currentTime = currentTime;
        return getComputedStyle(shape).clipPath;
      }, time);

  const shapes = await Promise.all([0, 100, 1200, 2400].map(shapeAt));
  expect(new Set(shapes).size).toBe(4);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await shapeAt(0)).toBe(await shapeAt(600));
});

test('scopes distinct spring tokens via NMotionScopeDirective and runs NFabMenu keyboard flow', async ({
  page,
}) => {
  const stiff = region(page).getByTestId('motion-scope-stiff');
  const soft = region(page).getByTestId('motion-scope-soft');

  await expect(stiff).toHaveAttribute('data-n-motion', 'extra-stiff');
  await expect(soft).toHaveAttribute('data-n-motion', 'low-stiffness');

  const stiffDuration = await stiff.evaluate((el) =>
    parseInt(getComputedStyle(el).getPropertyValue('--n-duration-spring-fast'), 10),
  );
  const softDuration = await soft.evaluate((el) =>
    parseInt(getComputedStyle(el).getPropertyValue('--n-duration-spring-fast'), 10),
  );
  expect(stiffDuration).toBeLessThan(softDuration);

  const trigger = stiff.getByRole('button', { name: 'Create actions' });
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');

  const docAction = stiff.getByRole('menuitem', { name: 'Document' });
  await expect(docAction).toBeVisible();
  await docAction.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(
    region(page).getByRole('status', { name: 'Selected FAB item' }),
  ).toHaveText('doc');

  // Escape collapses the FAB menu and returns focus to the trigger.
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await stiff.getByRole('menuitem', { name: 'Folder' }).focus();
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
});

test('settles createNeuralSpring2D smoothly toward target coordinates', async ({
  page,
}) => {
  const status = region(page).getByRole('status', {
    name: 'Spring orb position',
  });
  await expect(status).toHaveText('0,0');
  await region(page).getByRole('button', { name: 'Move spring orb' }).click();
  await expect(status).toHaveText('120,48', { timeout: 3000 });
});
