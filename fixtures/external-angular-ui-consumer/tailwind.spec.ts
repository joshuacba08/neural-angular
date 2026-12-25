import { expect, type Page, test } from '@playwright/test';
import { join } from 'node:path';

const origin = 'http://ui-consumer.test';

// The same page runs with both stylesheets, so only the CSS can differ.
test.beforeEach(async ({ page }) => {
  await page.route(`${origin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path:
        path === '/tailwind.css'
          ? join(__dirname, 'dist-tailwind/browser/styles.css')
          : join(__dirname, 'dist/browser', path === '/' ? 'index.html' : path),
    });
  });
  await page.clock.setFixedTime(new Date('2026-01-31T12:00:00Z'));
  // Slides that play by themselves would change between the measurements.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(origin);
  await page.addStyleTag({
    content:
      '*, ::before, ::after { transition: none !important; animation: none !important; }',
  });
});

test('keeps the size and weight of components under Tailwind Preflight', async ({
  page,
}) => {
  const before = await measureComponents(page);
  await useTailwind(page);
  const after = await measureComponents(page);

  expect(before.length).toBeGreaterThan(1000);
  expect(after).toHaveLength(before.length);
  const changed = before.flatMap((item, index) => {
    const now = after[index];
    const same =
      Math.abs(item.width - now.width) <= 5 &&
      Math.abs(item.height - now.height) <= 3 &&
      item.weight === now.weight;
    return same
      ? []
      : [
          `${item.name}: ${item.width}x${item.height} ${item.weight} -> ` +
            `${now.width}x${now.height} ${now.weight}`,
        ];
  });
  expect(changed).toEqual([]);
});

test('puts Neural styles above Preflight and below the utilities', async ({
  page,
}) => {
  await useTailwind(page);

  // Preflight resets the body and native inputs; Neural styles them again.
  await expect(page.locator('body')).toHaveCSS('font-size', '14px');
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(6, 6, 14)',
  );
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      'afterbegin',
      `<input type="text" id="plain" />
       <input type="text" id="utility" class="p-2 w-40" />`,
    );
  });
  await expect(page.locator('#plain')).toHaveCSS('height', '44px');
  await expect(page.locator('#plain')).toHaveCSS('padding-left', '16px');
  await expect(page.locator('#utility')).toHaveCSS('padding-left', '8px');
  await expect(page.locator('#utility')).toHaveCSS('width', '160px');

  // Component styles have no layer, so their host needs the important modifier.
  const button = page.locator('n-button').first();
  await button.evaluate((host) => host.classList.add('hidden'));
  await expect(button).toBeVisible();
  await button.evaluate((host) => host.classList.add('hidden!'));
  await expect(button).toBeHidden();
});

test('offers Neural tokens as utilities that follow the theme', async ({
  page,
}) => {
  await useTailwind(page);
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      'afterbegin',
      `<section data-n-theme="dark">
         <div id="dark" class="bg-n-surface-1 text-n-text-2 rounded-n-lg shadow-n-2 p-2 dark:p-8">A</div>
       </section>
       <section data-n-theme="light">
         <div id="light" class="bg-n-surface-1 text-n-text-2">B</div>
       </section>`,
    );
  });

  const dark = page.locator('#dark');
  await expect(dark).toHaveCSS('background-color', 'rgb(15, 15, 28)');
  await expect(dark).toHaveCSS('color', 'rgba(255, 255, 255, 0.66)');
  await expect(dark).toHaveCSS('border-radius', '16px');
  await expect(dark).toHaveCSS('box-shadow', /0px 4px 12px/);
  await expect(page.locator('#light')).toHaveCSS(
    'background-color',
    'rgb(255, 255, 255)',
  );

  // The system preference is dark in both cases: only the Neural theme counts.
  await expect(dark).toHaveCSS('padding-left', '32px');
  await page.evaluate(() => {
    document.documentElement.dataset['nTheme'] = 'light';
    document.documentElement.classList.remove('n-theme-dark');
    document
      .querySelector('#dark')
      ?.parentElement?.removeAttribute('data-n-theme');
  });
  await expect(dark).toHaveCSS('padding-left', '8px');
});

async function useTailwind(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const current = document.querySelector<HTMLLinkElement>(
          'link[rel="stylesheet"][href^="styles"]',
        );
        if (!current) {
          reject(new Error('The global stylesheet is missing.'));
          return;
        }
        const next = document.createElement('link');
        next.rel = 'stylesheet';
        next.onload = () => resolve();
        next.onerror = () => reject(new Error('tailwind.css did not load.'));
        next.href = '/tailwind.css';
        current.replaceWith(next);
      }),
  );
}

/**
 * Elements that a Neural template renders, without those that wrap content of
 * the app or share a row with it: Preflight resets that content on purpose.
 */
function measureComponents(page: Page) {
  return page.evaluate(() => {
    const templateOf = (element: Element) =>
      [...element.attributes].find(({ name }) => name.startsWith('_ngcontent-'))
        ?.name;
    const isNeural = (element: Element) => {
      const template = templateOf(element);
      const host =
        template &&
        element.closest(`[${template.replace('_ngcontent', '_nghost')}]`);
      return !!host && host.localName.startsWith('n-');
    };

    const hasAppContent = (element: Element) =>
      [...element.querySelectorAll('*')].some(
        (child) => !child.parentElement?.closest('svg') && !isNeural(child),
      );

    return [...document.querySelectorAll('app-consumer *')]
      .filter(
        (element) =>
          !element.parentElement?.closest('svg') &&
          isNeural(element) &&
          !hasAppContent(element.parentElement ?? element),
      )
      .map((element) => {
        const { width, height } = element.getBoundingClientRect();
        const heading = /^h[1-6]$/.test(element.localName);
        return {
          name: `${element.localName}.${element.getAttribute('class') ?? ''}`,
          width: Math.round(width * 10) / 10,
          height: Math.round(height * 10) / 10,
          weight: heading ? getComputedStyle(element).fontWeight : '',
        };
      });
  });
}
