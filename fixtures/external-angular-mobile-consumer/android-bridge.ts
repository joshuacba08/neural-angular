import type { Page } from '@playwright/test';

export const PLUGINS = ['App', 'Haptics', 'Keyboard', 'SystemBars'];

interface NativeCall {
  plugin: string;
  method: string;
  options: Record<string, unknown>;
}

interface NativeWindow {
  nativeCalls: NativeCall[];
  emitNative(event: string, data?: unknown): void;
}

/** Adds the same globals that Capacitor adds to the WebView on Android. */
export async function addAndroidBridge(
  page: Page,
  plugins = PLUGINS,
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
}

export async function emit(
  page: Page,
  event: string,
  data?: unknown,
): Promise<void> {
  await page.evaluate(
    ([name, value]) =>
      (globalThis as unknown as NativeWindow).emitNative(name as string, value),
    [event, data],
  );
}

export const back = (page: Page, canGoBack = true) =>
  emit(page, 'backButton', { canGoBack });

export async function callsTo(page: Page, name: string): Promise<unknown[]> {
  const calls = await page.evaluate(
    () => (globalThis as unknown as NativeWindow).nativeCalls,
  );
  return calls
    .filter((call) => `${call.plugin}.${call.method}` === name)
    .map((call) => call.options);
}
