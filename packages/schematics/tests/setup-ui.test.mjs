import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listApps, setupTailwind, setupUi } from '../src/index.ts';
import { apply, buildOptions, newApp } from './app.mjs';

const DARK = { name: 'dark', colorScheme: 'dark' };
const SAND = {
  name: 'warm-sand',
  colorScheme: 'light',
  custom: {
    label: 'Warm Sand',
    radiusMd: 12,
    colors: { primary: '#b45309', base: '#faf8f5' },
  },
};

const setup = (tree, options = {}) =>
  apply(setupUi({ project: 'shop', theme: DARK, ...options }), tree);
const count = (text, part) => text.split(part).length - 1;

test('loads the styles before the stylesheet of the app', async () => {
  for (const style of ['css', 'scss']) {
    const tree = await newApp({ style });
    assert.deepEqual(await setup(tree), []);
    assert.equal(
      tree.readText('/src/neural.css'),
      "@import '@neuralangular/angular-ui/styles';\n",
    );
    assert.deepEqual(buildOptions(tree).styles, [
      'src/neural.css',
      `src/styles.${style}`,
    ]);
  }
});

test('registers the providers, one in each line', async () => {
  const tree = await newApp();
  await setup(tree);
  const config = tree.readText('/src/app/app.config.ts');
  assert.match(
    config,
    /^ {4}provideNeuralTheme\(\{ defaultTheme: 'dark' \}\),$/m,
  );
  assert.match(config, /^ {4}provideNeuralIcons\(\),$/m);
  assert.match(config, /^ {4}provideNeuralOverlay\(\)$/m);
  assert.match(tree.readText('/src/index.html'), /<html data-n-theme="dark"/);
  assert.ok(!tree.exists('/src/app/dark.theme.ts'));
});

test('writes a custom theme next to the app config', async () => {
  const tree = await newApp();
  await setup(tree, { theme: SAND });
  assert.match(
    tree.readText('/src/app/warm-sand.theme.ts'),
    /export const warmSandTheme = defineNeuralTheme\(\{\n {2}name: 'warm-sand',/,
  );
  const config = tree.readText('/src/app/app.config.ts');
  assert.match(
    config,
    /import \{ warmSandTheme \} from '\.\/warm-sand\.theme'/,
  );
  assert.match(config, /themes: \[warmSandTheme\]/);
  assert.match(tree.readText('/src/index.html'), /data-n-theme="light"/);
});

test('the system theme leaves the page without a fixed theme', async () => {
  const tree = await newApp();
  await setup(tree, { theme: { name: 'system' } });
  assert.doesNotMatch(tree.readText('/src/index.html'), /data-n-theme/);
});

test('supports apps with a root module', async () => {
  const tree = await newApp({ standalone: false });
  await setup(tree, { theme: SAND });
  const file = tree.files.find((path) => /app[.-]module\.ts$/.test(path));
  const module = tree.readText(file);
  assert.match(module, /provideNeuralTheme\(\{/);
  assert.match(module, /provideNeuralOverlay\(\)/);
  assert.ok(tree.exists('/src/app/warm-sand.theme.ts'));
});

test('a second run changes nothing', async () => {
  const tree = await newApp({ style: 'scss' });
  await setup(tree, { theme: SAND });
  const before = tree.files.map((path) => [path, tree.readContent(path)]);
  const warnings = await setup(tree, { theme: DARK });
  assert.match(warnings[0], /already has a theme/);
  assert.deepEqual(
    tree.files.map((path) => [path, tree.readContent(path)]),
    before,
  );
});

test('changes the style language and renames the stylesheet', async () => {
  for (const [from, to] of [
    ['css', 'scss'],
    ['scss', 'css'],
  ]) {
    const tree = await newApp({ style: from });
    assert.deepEqual(await setup(tree, { style: to }), []);
    assert.ok(tree.exists(`/src/styles.${to}`));
    assert.ok(!tree.exists(`/src/styles.${from}`));
    assert.deepEqual(buildOptions(tree).styles, [
      'src/neural.css',
      `src/styles.${to}`,
    ]);
    assert.equal((await listApps(tree))[0].style, to);
  }
});

test('keeps a stylesheet that the other language cannot read', async () => {
  for (const [from, to, content] of [
    ['css', 'scss', "@import 'some-package/styles';"],
    ['scss', 'css', '$gap: 4px;\n.a { gap: $gap; }'],
  ]) {
    const tree = await newApp({ style: from });
    tree.overwrite(`/src/styles.${from}`, content);
    const [warning] = await setup(tree, { style: to });
    assert.match(warning, /keeps its name/);
    assert.equal(tree.readText(`/src/styles.${from}`), content);
    assert.equal((await listApps(tree))[0].style, to);
  }
});

test('with Tailwind CSS, loads the styles after its import', async () => {
  const tree = await newApp();
  tree.overwrite('/src/styles.css', "@import 'tailwindcss';\n.a { gap: 0 }\n");
  assert.equal((await listApps(tree))[0].tailwind, true);
  await setup(tree);
  assert.equal(
    tree.readText('/src/styles.css'),
    "@import 'tailwindcss';\n@import '@neuralangular/angular-ui/styles/tailwind';\n.a { gap: 0 }\n",
  );
  assert.ok(!tree.exists('/src/neural.css'));
});

test('adds Tailwind CSS to an app with SCSS', async () => {
  const tree = await newApp({ style: 'scss' });
  await apply(setupTailwind('shop'), tree);
  await setup(tree);
  assert.deepEqual(buildOptions(tree).styles, [
    'src/tailwind.css',
    'src/styles.scss',
  ]);
  assert.equal(
    tree.readText('/src/tailwind.css'),
    "@import 'tailwindcss';\n@import '@neuralangular/angular-ui/styles/tailwind';\n",
  );
  assert.deepEqual(tree.readJson('/.postcssrc.json'), {
    plugins: { '@tailwindcss/postcss': {} },
  });
  const { devDependencies } = tree.readJson('/package.json');
  for (const name of ['tailwindcss', '@tailwindcss/postcss', 'postcss']) {
    assert.ok(devDependencies[name], name);
  }
});

test('keeps the styles and providers that the app already has', async () => {
  const tree = await newApp();
  tree.overwrite(
    '/src/styles.css',
    "@import '@neuralangular/angular-ui/styles';\n",
  );
  const config = tree.readText('/src/app/app.config.ts');
  tree.overwrite(
    '/src/app/app.config.ts',
    `import { provideNeuralIcons } from '@neuralangular/angular-ui';\n${config.replace('providers: [', 'providers: [\n    provideNeuralIcons(),')}`,
  );
  await setup(tree);
  assert.deepEqual(buildOptions(tree).styles, ['src/styles.css']);
  assert.equal(
    count(tree.readText('/src/app/app.config.ts'), 'provideNeuralIcons()'),
    1,
  );
});

test('without a theme, keeps the one of the app or starts with dark', async () => {
  const tree = await newApp();
  assert.deepEqual(await setup(tree, { theme: undefined }), []);
  const config = tree.readText('/src/app/app.config.ts');
  assert.match(config, /defaultTheme: 'dark'/);
  assert.deepEqual(await setup(tree, { theme: undefined }), []);
  assert.equal(tree.readText('/src/app/app.config.ts'), config);
});

test('rejects a project that does not exist', async () => {
  await assert.rejects(
    setup(await newApp(), { project: 'other' }),
    /no project "other"/,
  );
});

test('replaces an import that Sass cannot read', async () => {
  const tree = await newApp({ style: 'scss' });
  tree.overwrite(
    '/src/styles.scss',
    "@use '@neuralangular/angular-ui/styles';\n",
  );
  const [warning] = await setup(tree);
  assert.match(warning, /Remove the import .* from src\/styles\.scss/);
  assert.ok(tree.exists('/src/neural.css'));
});

test('accepts the import that Sass leaves to Angular', async () => {
  const tree = await newApp({ style: 'scss' });
  tree.overwrite(
    '/src/styles.scss',
    "@import url('@neuralangular/angular-ui/styles');\n",
  );
  assert.deepEqual(await setup(tree), []);
  assert.ok(!tree.exists('/src/neural.css'));
});
