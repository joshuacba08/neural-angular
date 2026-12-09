import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = process.cwd();
const fixture = resolve('fixtures/external-angular-ui-consumer');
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
  run(
    'tar',
    ['-xf', join(consumer, tarball), '--strip-components=1', '-C', installedUi],
    consumer,
    30_000,
  );
  cpSync(fixture, consumer, { recursive: true });

  run(
    process.execPath,
    [resolve('node_modules/@angular/cli/bin/ng.js'), 'build'],
    consumer,
    120_000,
  );
  run(
    process.execPath,
    [
      resolve('node_modules/@playwright/test/cli.js'),
      'test',
      '--config',
      join(consumer, 'playwright.config.ts'),
    ],
    root,
    120_000,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}

function run(command, args, cwd, timeout) {
  execFileSync(command, args, { cwd, timeout, stdio: 'inherit' });
}
