import { expect, type Page, test } from '@playwright/test';
import { extname, join } from 'node:path';

const origin = 'http://mobile-consumer.test';
const browserFiles = join(__dirname, 'dist/browser');
const PLUGINS = ['App', 'Haptics', 'Keyboard', 'SystemBars'];

interface NativeCall {
  plugin: string;
  method: string;
  options: Record<string, unknown>;
}

interface NativeWindow {
  nativeCalls: NativeCall[];
  emitNative(event: string, data?: unknown): void;
}

let problems: string[];

test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) {
      problems.push(message.text());
    }
  });
  await page.route(`${origin}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    return route.fulfill({
      path: join(browserFiles, extname(path) ? path : 'index.html'),
    });
  });
});

test('does nothing in a browser', async ({ page }) => {
  await page.goto(origin);
  await expect(page.getByLabel('Platform')).toHaveText('web');
  await page.getByRole('button', { name: 'Tap' }).click();
  await page.getByRole('button', { name: 'Use light theme' }).click();
  await expect(page.locator('html')).toHaveClass(/n-theme-light/);
  await expect(page.getByLabel('Keyboard')).toHaveText('false');
  expect(problems).toEqual([]);
});

test.describe('on Android', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 16) Chrome/140.0.0.0' });

  test('gives the system bars the theme of the app', async ({ page }) => {
    await openOnAndroid(page);
    await expect(page.getByLabel('Platform')).toHaveText('android');
    await expect
      .poll(() => callsTo(page, 'SystemBars.setStyle'))
      .toEqual([{ style: 'DARK' }]);
    await page.getByRole('button', { name: 'Use light theme' }).click();
    await expect
      .poll(() => callsTo(page, 'SystemBars.setStyle'))
      .toEqual([{ style: 'DARK' }, { style: 'LIGHT' }]);
    expect(problems).toEqual([]);
  });

  test('reports the keyboard and makes the phone vibrate', async ({ page }) => {
    await openOnAndroid(page);
    const keyboard = page.getByLabel('Keyboard');
    await emit(page, 'keyboardWillShow', { keyboardHeight: 300 });
    await expect(keyboard).toHaveText('true');
    await emit(page, 'keyboardWillHide');
    await expect(keyboard).toHaveText('false');

    await page.getByRole('button', { name: 'Tap' }).click();
    await page.getByRole('button', { name: 'Fail' }).click();
    expect(await callsTo(page, 'Haptics.impact')).toEqual([{ style: 'LIGHT' }]);
    expect(await callsTo(page, 'Haptics.notification')).toEqual([
      { type: 'ERROR' },
    ]);
    expect(problems).toEqual([]);
  });

  test('goes back one step at a time', async ({ page }) => {
    await openOnAndroid(page);
    await page.getByRole('link', { name: 'Open chat' }).click();
    const chat = page.getByRole('heading', { name: 'Chat' });
    await expect(chat).toBeVisible();

    // 1. The open layer, even with a handler waiting.
    await page.getByRole('button', { name: 'Start steps' }).click();
    const step = page.getByLabel('Step');
    await page.getByRole('button', { name: 'Open dialog' }).click();
    const dialog = page.getByRole('dialog', { name: 'Details' });
    await expect(dialog).toBeVisible();
    await back(page);
    await expect(dialog).toHaveCount(0);

    await page.getByRole('combobox', { name: 'Model' }).click();
    await expect(page.getByRole('listbox')).toBeVisible();
    await back(page);
    await expect(page.getByRole('listbox')).toHaveCount(0);

    // This list has no backdrop.
    await page.getByRole('combobox', { name: 'City' }).fill('Li');
    await expect(page.getByRole('option', { name: 'Lima' })).toBeVisible();
    await back(page);
    await expect(page.getByRole('option', { name: 'Lima' })).toHaveCount(0);
    await expect(step).toHaveText('2');

    // 2. The handlers of the app, until they return false.
    await back(page);
    await back(page);
    await expect(step).toHaveText('0');
    await expect(chat).toBeVisible();

    // 3. The history. 4. The background.
    await back(page);
    await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
    expect(await callsTo(page, 'App.minimizeApp')).toHaveLength(0);
    await back(page);
    expect(await callsTo(page, 'App.minimizeApp')).toHaveLength(1);
    expect(problems).toEqual([]);
  });

  test('stops calling a handler that was removed', async ({ page }) => {
    await openOnAndroid(page);
    await page.getByRole('button', { name: 'Start steps' }).click();
    await page.getByRole('button', { name: 'Stop steps' }).click();
    await back(page);
    await expect(page.getByLabel('Step')).toHaveText('2');
    expect(await callsTo(page, 'App.minimizeApp')).toHaveLength(1);
  });

  test('goes home from a screen without history', async ({ page }) => {
    await openOnAndroid(page, { path: '/chat?from=link' });
    await back(page, false);
    await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
    expect(await callsTo(page, 'App.minimizeApp')).toHaveLength(0);
  });

  test('keeps working without some plugins', async ({ page }) => {
    await openOnAndroid(page, { plugins: ['App', 'SystemBars'] });
    await expect(page.getByLabel('Platform')).toHaveText('android');
    await page.getByRole('button', { name: 'Tap' }).click();
    await back(page);
    expect(await callsTo(page, 'App.minimizeApp')).toHaveLength(1);
    expect(problems).toHaveLength(2);
    expect(problems[0]).toContain('Add @capacitor/keyboard');
    expect(problems[1]).toContain('A native call failed');
  });
});

test.describe('on Android with an old WebView', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 15) Chrome/139.0.0.0' });

  test('leaves the system bars with the Android theme', async ({ page }) => {
    await openOnAndroid(page);
    await page.getByRole('button', { name: 'Use light theme' }).click();
    await expect
      .poll(() => callsTo(page, 'SystemBars.setStyle'))
      .toEqual([{ style: 'DEFAULT' }, { style: 'DEFAULT' }]);
  });
});

/** Adds the same globals that Capacitor adds to the WebView on Android. */
async function openOnAndroid(
  page: Page,
  { path = '/', plugins = PLUGINS } = {},
): Promise<void> {
  await page.addInitScript((names: string[]) => {
    const calls: NativeCall[] = [];
    const listeners = new Map<string, (data: unknown) => void>();
    const method = (name: string, rtype: string) => ({ name, rtype });
    Object.assign(globalThis, {
      nativeCalls: calls,
      emitNative: (event: string, data: unknown) =>
        listeners.get(event)?.(data),
      androidBridge: {},
      Capacitor: {
        PluginHeaders: names.map((name) => ({
          name,
          methods: [
            method('addListener', 'callback'),
            method('removeListener', 'callback'),
            method('impact', 'promise'),
            method('minimizeApp', 'promise'),
            method('notification', 'promise'),
            method('setStyle', 'promise'),
          ],
        })),
        nativePromise: async (
          plugin: string,
          name: string,
          options: Record<string, unknown>,
        ) => {
          calls.push({ plugin, method: name, options });
        },
        nativeCallback: async (
          _plugin: string,
          _name: string,
          options: { eventName: string },
          callback: (data: unknown) => void,
        ) => {
          listeners.set(options.eventName, callback);
          return options.eventName;
        },
      },
    });
  }, plugins);
  await page.goto(origin + path);
  // Angular replaces the page that was rendered on the server.
  await expect(page.getByLabel('Platform')).toHaveText('android');
}

async function emit(page: Page, event: string, data?: unknown): Promise<void> {
  await page.evaluate(
    ([name, value]) =>
      (globalThis as unknown as NativeWindow).emitNative(name as string, value),
    [event, data],
  );
}

const back = (page: Page, canGoBack = true) =>
  emit(page, 'backButton', { canGoBack });

async function callsTo(page: Page, name: string): Promise<unknown[]> {
  const calls = await page.evaluate(
    () => (globalThis as unknown as NativeWindow).nativeCalls,
  );
  return calls
    .filter((call) => `${call.plugin}.${call.method}` === name)
    .map((call) => call.options);
}
