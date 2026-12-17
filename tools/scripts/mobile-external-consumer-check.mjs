// Installs the packed Mobile and UI packages in a temporary app, builds it, and
// tests it in Chromium with a copy of the bridge that Capacitor adds on Android.
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { packPackage, run } from './lib/npm.mjs';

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
  const tarball = packPackage(folder, join(consumer, 'tarballs', folder));
  const target = join(consumer, 'node_modules', name);
  mkdirSync(target, { recursive: true });
  // Relative paths: GNU tar reads "C:" as the name of a remote host.
  const archive = relative(target, tarball).replaceAll('\\', '/');
  run('tar', ['-xf', archive, '--strip-components=1'], target, 30_000);
}
