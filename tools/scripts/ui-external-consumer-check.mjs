import { execFileSync } from 'node:child_process';
import {
  cpSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = process.cwd();
const fixture = resolve('fixtures/external-angular-ui-consumer');
checkCoverage();

const temporaryParent = resolve('tmp');
mkdirSync(temporaryParent, { recursive: true });
const consumer = mkdtempSync(join(temporaryParent, 'ui-consumer-'));

try {
  const packageRoot = resolve('packages/ui');
  const packDestination = relative(packageRoot, consumer);
  const npmArgs = [
    'pack',
    '--offline',
    '--ignore-scripts',
    '--cache',
    join(packDestination, 'npm-cache'),
    '--pack-destination',
    packDestination,
  ];
  if (process.platform === 'win32') {
    run('cmd.exe', ['/d', '/c', 'npm.cmd', ...npmArgs], packageRoot, 30_000);
  } else {
    run('npm', npmArgs, packageRoot, 30_000);
  }

  const tarball = readdirSync(consumer).find((name) => name.endsWith('.tgz'));
  if (!tarball) {
    throw new Error('npm pack did not produce a UI tarball.');
  }

  const installedUi = join(consumer, 'node_modules/@neuralangular/angular-ui');
  mkdirSync(installedUi, { recursive: true });
  // Relative path: GNU tar reads "C:" as the name of a remote host.
  const archive = relative(installedUi, join(consumer, tarball)).replaceAll(
    '\\',
    '/',
  );
  run('tar', ['-xf', archive, '--strip-components=1'], installedUi, 30_000);
  cpSync(fixture, consumer, { recursive: true });

  for (const project of ['consumer', 'consumer-tailwind']) {
    run(
      process.execPath,
      [resolve('node_modules/@angular/cli/bin/ng.js'), 'build', project],
      consumer,
      120_000,
    );
  }
  run(
    process.execPath,
    [
      resolve('node_modules/@playwright/test/cli.js'),
      'test',
      '--config',
      join(consumer, 'playwright.config.ts'),
    ],
    root,
    300_000,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}

function run(command, args, cwd, timeout) {
  execFileSync(command, args, { cwd, timeout, stdio: 'inherit' });
}

/** Every public component and directive must be used in the consumer app. */
function checkCoverage() {
  // Rendered by other components, never by an app.
  const internal = new Set([
    'NOrgChartNodeComponent',
    'NTooltipComponent',
    'NTreeNodeComponent',
  ]);
  const manifest = JSON.parse(
    readFileSync(resolve('packages/ui/ai/manifest.json'), 'utf8'),
  );
  const source = globSync('*.ts', { cwd: fixture })
    .map((name) => readFileSync(join(fixture, name), 'utf8'))
    .join('\n');
  const missing = manifest.declarations
    .map(({ name }) => name)
    .filter(
      (name) => !internal.has(name) && !new RegExp(`\\b${name}\\b`).test(source),
    );
  if (missing.length > 0) {
    throw new Error(
      `Use these in fixtures/external-angular-ui-consumer: ${missing.join(', ')}`,
    );
  }
}
