import assert from 'node:assert/strict';
import { test } from 'node:test';
import { APP, createApp, fakeNpm, neural, spec } from './app.mjs';

test('--dry-run shows the changes and writes nothing', (t) => {
  const app = createApp(t);
  const { status, output } = neural(
    ['init', '--dry-run', '--theme', 'paper-indigo'],
    app.folder,
  );
  assert.equal(status, 0, output);
  assert.ok(output.includes(`+ ${spec('ui')}`), output);
  assert.match(output, /\+ @angular\/forms@22\.3\.1/);
  assert.match(output, /\+@import '@neuralangular\/angular-ui\/styles';/);
  assert.match(output, /\+.*defaultTheme: paperIndigoTheme\.name/);
  assert.match(output, /Nothing changed/);
  assert.ok(!app.has('src/neural.css'));
  for (const path of Object.keys(APP)) {
    assert.equal(app.read(path), APP[path], path);
  }
});

test('--yes writes the files, and a second run changes nothing', (t) => {
  const app = createApp(t);
  const args = ['init', '--yes', '--skip-install', '--style', 'css'];
  const first = neural(args, app.folder);
  assert.equal(first.status, 0, first.output);
  assert.ok(first.output.includes(`npm install "${spec('ui')}"`), first.output);
  assert.ok(app.has('src/styles.css') && !app.has('src/styles.scss'));
  assert.match(app.read('src/app/app.config.ts'), /defaultTheme: 'dark'/);
  assert.deepEqual(
    JSON.parse(app.read('angular.json')).projects.shop.architect.build.options
      .styles,
    ['src/neural.css', 'src/styles.css'],
  );

  const second = neural(args, app.folder);
  assert.equal(second.status, 0, second.output);
  assert.doesNotMatch(second.output, /Files to change/);
  assert.match(second.output, /ready when you install the packages/);
});

test('installs the exact ranges before it writes', (t) => {
  const app = createApp(t);
  const { status, output } = neural(
    ['init', '--yes'],
    app.folder,
    fakeNpm(app.folder, 0),
  );
  assert.equal(status, 0, output);
  const [command, ...packages] = JSON.parse(app.read('npm.json'));
  assert.equal(command, 'install');
  assert.ok(packages.includes('@angular/cdk@^22.0.0'), packages.join(' '));
  assert.ok(packages.includes('@angular/forms@22.3.1'), packages.join(' '));
  assert.ok(!packages.some((name) => name.startsWith('@angular/core@')));
  assert.ok(app.has('src/neural.css'));
});

test('a failed install leaves the source as it was', (t) => {
  const app = createApp(t);
  const { status, output } = neural(
    ['init', '--yes'],
    app.folder,
    fakeNpm(app.folder, 1),
  );
  assert.equal(status, 1);
  assert.match(output, /registry says no/);
  assert.match(output, /No source file changed/);
  assert.ok(!app.has('src/neural.css'));
  assert.equal(app.read('src/app/app.config.ts'), APP['src/app/app.config.ts']);
});

test('explains why it cannot start', (t) => {
  const angular = (version) => ({
    'node_modules/@angular/core/package.json': JSON.stringify({ version }),
  });
  for (const [files, args, message] of [
    [{}, [], /Use --yes/],
    [{}, ['--yes', '--theme', 'nope'], /Unknown theme "nope"/],
    [{}, ['--yes', '--style', 'less'], /css or scss/],
    [{}, ['--yes', '--project', 'nope'], /no app "nope".*shop/],
    [{ 'angular.json': null }, ['--yes'], /no angular\.json/],
    [angular('21.2.0'), ['--yes'], /needs Angular \^22.*21\.2\.0/],
    [
      { 'node_modules/@angular/core/package.json': null },
      ['--yes'],
      /Angular is not installed/,
    ],
  ]) {
    const { status, stderr } = neural(
      ['init', ...args],
      createApp(t, files).folder,
    );
    assert.equal(status, 1, stderr);
    assert.match(stderr, message);
  }
});

test('shows the help of each command', () => {
  assert.match(
    neural(['--help']).stdout,
    /new[\s\S]*init[\s\S]*add[\s\S]*doctor/,
  );
  assert.match(neural(['init', '--help']).stdout, /warm-sand/);
  assert.match(neural(['add', '-h']).stdout, /charts[\s\S]*mobile/);
  assert.match(neural(['doctor', '--help']).stdout, /exits with code 1/);
  assert.match(neural(['--version']).stdout, /^\d+\.\d+\.\d+\n$/);
  assert.equal(neural(['nope']).status, 1);
  assert.equal(neural(['doctor', '--theme', 'dark']).status, 1);
});
