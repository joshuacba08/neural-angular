import assert from 'node:assert/strict';
import { test } from 'node:test';
import { THEME_PRESETS } from '../../mcp/src/blueprint-theme.ts';
import { contrastProblems, readableColors } from '../src/contrast.ts';
import { PALETTE } from '../src/theme-creator.ts';
import { checkThemeName, customTheme } from '../src/themes.ts';
import { createApp, createUiApp, neural } from './app.mjs';

const CONFIG = 'src/app/app.config.ts';

test('changes the theme to one that exists', (t) => {
  const app = createUiApp(t);
  const { status, output } = neural(
    ['theme', 'paper-indigo', '--yes'],
    app.folder,
  );
  assert.equal(status, 0, output);
  assert.match(app.read(CONFIG), /defaultTheme: paperIndigoTheme\.name/);
  assert.ok(app.has('src/app/paper-indigo.theme.ts'));
  assert.match(app.read('src/index.html'), /data-n-theme="light"/);

  const again = neural(['theme', 'paper-indigo', '--yes'], app.folder);
  assert.match(again.output, /already set up/);
});

test('creates a theme with the colors of the options', (t) => {
  const app = createUiApp(t);
  const args = '--primary 7c3aed --background #fff --scheme light --radius 4';
  const { status, output } = neural(
    ['theme', ...args.split(' '), '--name', 'Océano Claro', '--yes'],
    app.folder,
  );
  assert.equal(status, 0, output);
  assert.doesNotMatch(output, /hard to read/);
  const theme = app.read('src/app/oceano-claro.theme.ts');
  assert.match(theme, /export const oceanoClaroTheme/);
  assert.match(theme, /label: 'Océano Claro'/);
  assert.match(theme, /radiusMd: 4,/);
  assert.match(theme, /primary: '#7c3aed',\n {4}base: '#ffffff'/);
});

test('starts from the colors of a preset', (t) => {
  const app = createUiApp(t);
  const { output } = neural(
    ['theme', 'nordic-slate', '--primary', '#f472b6', '--yes'],
    app.folder,
  );
  const preset = THEME_PRESETS.find(({ name }) => name === 'nordic-slate');
  const theme = app.read('src/app/custom.theme.ts');
  assert.match(theme, /primary: '#f472b6'/, output);
  assert.ok(theme.includes(`secondary: '${preset.secondary}'`));
  assert.ok(theme.includes(`base: '${preset.base}'`));
});

test('warns about colors that are hard to read, and offers others', (t) => {
  const { output } = neural(
    ['theme', '--primary', '1e1b4b', '--dry-run'],
    createUiApp(t).folder,
  );
  assert.match(output, /hard to read/);
  const [, color] = /Try --primary "(#[0-9a-f]{6})"/.exec(output);
  assert.deepEqual(contrastProblems({ primary: color }), []);
});

test('every color of the creator is easy to read', () => {
  for (const colorScheme of ['dark', 'light']) {
    for (const [name, colors] of Object.entries(PALETTE)) {
      const color = colors[colorScheme];
      const input = { colorScheme, primary: color, secondary: color };
      assert.deepEqual(contrastProblems(input), [], `${name} ${colorScheme}`);
      assert.deepEqual(readableColors(input), {});
    }
  }
});

test('checks the name of a theme', () => {
  assert.equal(checkThemeName('Ocean Night'), undefined);
  for (const name of ['', '  ', '2026', '¿?', 'Dark', 'system']) {
    assert.ok(checkThemeName(name), name);
  }
  assert.throws(() => customTheme('light', {}), /already has a theme/);
});

test('init keeps the theme of the app', (t) => {
  const app = createUiApp(t);
  neural(['theme', 'warm-sand', '--yes'], app.folder);
  const { status, output } = neural(
    ['init', '--yes', '--skip-install'],
    app.folder,
  );
  assert.equal(status, 0, output);
  assert.match(output, /keeps its theme.*neural/);
  assert.match(app.read(CONFIG), /warmSandTheme\.name/);
});

test('explains what is wrong', (t) => {
  const ready = createUiApp(t).folder;
  for (const [args, message, folder = ready] of [
    [[], /Choose a theme.*warm-sand/],
    [['nope'], /Unknown theme "nope"/],
    [['dark', 'light'], /only one theme/],
    [['--primary', 'blue'], /Invalid hex color "blue"/],
    [['--scheme', 'blue'], /dark or light/],
    [['--radius', '30'], /from 0 to 24/],
    [['--primary', '7c3aed', '--name', 'dark'], /already has a theme/],
    [['light'], /needs Angular UI.*init/, createApp(t).folder],
  ]) {
    const { status, stderr } = neural(['theme', ...args, '--yes'], folder);
    assert.equal(status, 1, args.join(' '));
    assert.match(stderr, message);
  }
});
