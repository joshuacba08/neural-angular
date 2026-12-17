// Creates an app from templates/mobile-starter outside the workspace, with the
// packed UI and Mobile packages, builds it, and tests it in Chromium.
//
//   node tools/scripts/mobile-starter-check.mjs          check and clean up
//   node tools/scripts/mobile-starter-check.mjs --keep   keep the app
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { packPackage, run, runNpm } from './lib/npm.mjs';

const keep = process.argv.includes('--keep');
const template = resolve('templates/mobile-starter');
mkdirSync(resolve('tmp'), { recursive: true });
const tarballs = mkdtempSync(resolve('tmp/mobile-starter-'));
// Outside the workspace, so that its node_modules cannot hide a missing package.
const app = mkdtempSync(join(tmpdir(), 'neural-mobile-starter-'));

try {
  cpSync(template, app, {
    recursive: true,
    // What you leave behind when you try the template in place.
    filter: (path) =>
      !['.angular', 'android', 'dist', 'node_modules'].includes(basename(path)),
  });

  const manifestPath = join(app, 'package.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  for (const [name, folder] of [
    ['@neuralangular/angular-ui', 'packages/ui'],
    ['@neuralangular/angular-mobile', 'packages/mobile'],
  ]) {
    // The copy gets the local packages, so a wrong range would go unnoticed.
    const { version } = JSON.parse(
      readFileSync(resolve(folder, 'package.json'), 'utf8'),
    );
    if (manifest.dependencies[name] !== `^${version}`) {
      throw new Error(
        `Set ${name} to ^${version} in templates/mobile-starter/package.json.`,
      );
    }
    const tarball = packPackage(folder, join(tarballs, basename(folder)));
    cpSync(tarball, join(app, basename(tarball)));
    manifest.dependencies[name] = `file:${basename(tarball)}`;
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  runNpm(['install', '--no-audit', '--no-fund'], app, 600_000);
  run(
    process.execPath,
    [join(app, 'node_modules/@angular/cli/bin/ng.js'), 'build'],
    app,
    180_000,
    { ...process.env, NG_CLI_ANALYTICS: 'false' },
  );
  run(
    process.execPath,
    [
      resolve('node_modules/@playwright/test/cli.js'),
      'test',
      '--config',
      resolve('fixtures/mobile-starter/playwright.config.ts'),
    ],
    process.cwd(),
    300_000,
    { ...process.env, STARTER_FILES: join(app, 'dist/browser') },
  );
} finally {
  rmSync(tarballs, { recursive: true, force: true });
  if (keep) {
    console.log(`The app is in ${app}`);
  } else {
    rmSync(app, { recursive: true, force: true });
  }
}
