// Installs the packed Mobile and UI packages in a temporary app, builds it, and
// tests it in Chromium with a copy of the bridge that Capacitor adds on Android.
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  symlinkSync,
} from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = process.cwd();
const temporaryParent = resolve('tmp');
mkdirSync(temporaryParent, { recursive: true });
const consumer = mkdtempSync(join(temporaryParent, 'mobile-consumer-'));

try {
  install('packages/ui', '@neuralangular/angular-ui');
  install('packages/mobile', '@neuralangular/angular-mobile');
  // The app supplies the peers: Angular from the workspace, Capacitor from here.
  symlinkSync(
    resolve('packages/mobile/node_modules/@capacitor'),
    join(consumer, 'node_modules/@capacitor'),
    'junction',
  );
  cpSync(resolve('fixtures/external-angular-mobile-consumer'), consumer, {
    recursive: true,
  });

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
    300_000,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}

/** Packs a package like npm publish does, and unpacks it in the app. */
function install(folder, name) {
  const packageRoot = resolve(folder);
  const tarballs = join(consumer, 'tarballs', folder);
  mkdirSync(tarballs, { recursive: true });
  const destination = relative(packageRoot, tarballs);
  const npmArgs = [
    'pack',
    '--offline',
    '--ignore-scripts',
    '--cache',
    join(destination, 'npm-cache'),
    '--pack-destination',
    destination,
  ];
  if (process.platform === 'win32') {
    run('cmd.exe', ['/d', '/c', 'npm.cmd', ...npmArgs], packageRoot, 30_000);
  } else {
    run('npm', npmArgs, packageRoot, 30_000);
  }

  const tarball = readdirSync(tarballs).find((file) => file.endsWith('.tgz'));
  const target = join(consumer, 'node_modules', name);
  mkdirSync(target, { recursive: true });
  // Relative paths: GNU tar reads "C:" as the name of a remote host.
  const archive = relative(target, join(tarballs, tarball)).replaceAll(
    '\\',
    '/',
  );
  run('tar', ['-xf', archive, '--strip-components=1'], target, 30_000);
}

function run(command, args, cwd, timeout) {
  execFileSync(command, args, { cwd, timeout, stdio: 'inherit' });
}
