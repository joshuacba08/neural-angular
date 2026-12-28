import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setTheme, setupUi } from '../src/index.ts';
import { apply, newApp } from './app.mjs';

const CONFIG = '/src/app/app.config.ts';
const LIGHT = { name: 'light', colorScheme: 'light' };
const OCEAN = {
  name: 'ocean-night',
  colorScheme: 'dark',
  custom: {
    label: "Ocean's night",
    radiusMd: 8,
    colors: { primary: '#38bdf8', base: '#0a0a15' },
  },
};

const set = (tree, theme) => apply(setTheme('shop', theme), tree);

/** An app with Angular UI, or with this call to provideNeuralTheme(). */
async function themedApp(call) {
  const tree = await newApp();
  await apply(setupUi({ project: 'shop' }), tree);
  if (call) {
    const text = tree.readText(CONFIG);
    tree.overwrite(
      CONFIG,
      text.replace("provideNeuralTheme({ defaultTheme: 'dark' })", call),
    );
    assert.notEqual(tree.readText(CONFIG), text);
  }
  return tree;
}

test('registers a new theme and starts the app with it', async () => {
  const tree = await themedApp();
  await set(tree, OCEAN);
  const config = tree.readText(CONFIG);
  assert.match(
    config,
    /^import \{ oceanNightTheme \} from '\.\/ocean-night\.theme';$/m,
  );
  assert.match(
    config,
    /provideNeuralTheme\(\{ themes: \[oceanNightTheme\], defaultTheme: oceanNightTheme\.name \}\)/,
  );
  const theme = tree.readText('/src/app/ocean-night.theme.ts');
  assert.match(theme, /label: 'Ocean\\'s night'/);
  assert.match(theme, /primary: '#38bdf8'/);
});

test('keeps the other themes and options', async () => {
  const tree = await themedApp(`provideNeuralTheme({
      storage: true,
      defaultTheme: first.name,
      themes: [first],
    })`);
  await set(tree, OCEAN);
  assert.match(
    tree.readText(CONFIG),
    /storage: true,\n {6}defaultTheme: oceanNightTheme\.name,\n {6}themes: \[first, oceanNightTheme\],/,
  );
  // Back to a theme of Angular UI.
  await set(tree, LIGHT);
  assert.match(tree.readText(CONFIG), /defaultTheme: 'light'/);
  assert.match(tree.readText(CONFIG), /themes: \[first, oceanNightTheme\]/);
});

test('adds the options that are missing', async () => {
  for (const [call, expected] of [
    [
      'provideNeuralTheme()',
      'provideNeuralTheme({ defaultTheme: oceanNightTheme.name, themes: [oceanNightTheme] })',
    ],
    [
      'provideNeuralTheme({ themes: [] })',
      'provideNeuralTheme({ defaultTheme: oceanNightTheme.name, themes: [oceanNightTheme] })',
    ],
  ]) {
    const tree = await themedApp(call);
    await set(tree, OCEAN);
    assert.ok(tree.readText(CONFIG).includes(expected), tree.readText(CONFIG));
  }
});

test('a second run changes nothing, and new colors change the theme', async () => {
  const tree = await themedApp();
  await set(tree, OCEAN);
  const config = tree.readText(CONFIG);
  await set(tree, OCEAN);
  assert.equal(tree.readText(CONFIG), config);

  const colors = { ...OCEAN.custom.colors, primary: '#22d3ee' };
  await set(tree, { ...OCEAN, custom: { ...OCEAN.custom, colors } });
  assert.equal(tree.readText(CONFIG), config);
  assert.match(
    tree.readText('/src/app/ocean-night.theme.ts'),
    /primary: '#22d3ee'/,
  );
});

test('sets the color scheme of the page', async () => {
  const tree = await themedApp();
  const html = () => tree.readText('/src/index.html');
  assert.match(html(), /<html[^>]* data-n-theme="dark"/);
  await set(tree, LIGHT);
  assert.match(html(), /<html[^>]* data-n-theme="light"/);
  assert.equal(html().match(/data-n-theme/g).length, 1);
  await set(tree, { name: 'system' });
  assert.doesNotMatch(html(), /data-n-theme/);
});

test('supports apps with a root module', async () => {
  const tree = await newApp({ standalone: false });
  await apply(setupUi({ project: 'shop' }), tree);
  await set(tree, OCEAN);
  const file = tree.files.find((path) => /app[.-]module\.ts$/.test(path));
  const module = tree.readText(file);
  assert.match(module, /defaultTheme: oceanNightTheme\.name/);
  assert.match(module, /^import \{ oceanNightTheme \}/m);
});

test('explains what it cannot change', async () => {
  await assert.rejects(set(await newApp(), OCEAN), /no theme to change/);
  for (const call of [
    'provideNeuralTheme(options)',
    'provideNeuralTheme({ themes: THEMES })',
  ]) {
    await assert.rejects(
      set(await themedApp(call), OCEAN),
      /app\.config\.ts configures provideNeuralTheme\(\) in a way/,
    );
  }
});
