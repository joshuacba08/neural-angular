import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const bin =
  process.env.NEURAL_CLI_BIN ??
  fileURLToPath(new URL('../dist/bin.js', import.meta.url));

export const APP = {
  'package.json': JSON.stringify({
    name: 'shop',
    packageManager: 'npm@11.0.0',
    dependencies: { '@angular/core': '^22.3.0', '@angular/common': '^22.3.0' },
  }),
  'node_modules/@angular/core/package.json': JSON.stringify({
    name: '@angular/core',
    version: '22.3.1',
  }),
  'angular.json': JSON.stringify({
    version: 1,
    projects: {
      shop: {
        projectType: 'application',
        root: '',
        sourceRoot: 'src',
        architect: {
          build: {
            builder: '@angular/build:application',
            options: { browser: 'src/main.ts', styles: ['src/styles.scss'] },
          },
        },
      },
    },
  }),
  'src/index.html': '<!doctype html>\n<html lang="en"></html>\n',
  'src/styles.scss': '',
  'src/main.ts': `import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';

bootstrapApplication(App, appConfig);
`,
  'src/app/app.config.ts': `import { ApplicationConfig } from '@angular/core';

export const appConfig: ApplicationConfig = {
  providers: []
};
`,
};

/** Writes an app in a temporary folder that the test removes. */
export function createApp(t, files = {}) {
  const folder = mkdtempSync(join(tmpdir(), 'neural-cli-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  for (const [path, content] of Object.entries({ ...APP, ...files })) {
    if (content === null) continue;
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), content);
  }
  const read = (path) => readFileSync(join(folder, path), 'utf8');
  const write = (path, content) => writeFileSync(join(folder, path), content);
  const has = (path) => existsSync(join(folder, path));
  return { folder, read, write, has };
}

export function neural(args, cwd = process.cwd(), env = {}) {
  const result = spawnSync(process.execPath, [bin, ...args], {
    cwd,
    encoding: 'utf8',
    // Nx sets FORCE_COLOR, which wins over NO_COLOR.
    env: { ...process.env, FORCE_COLOR: undefined, NO_COLOR: '1', ...env },
  });
  return { ...result, output: result.stdout + result.stderr };
}

/** An npm that saves its arguments in npm.json, and ends with the given code. */
export function fakeNpm(folder, exitCode) {
  const script = join(folder, 'fake-npm.cjs');
  writeFileSync(
    script,
    `require('fs').writeFileSync(${JSON.stringify(join(folder, 'npm.json'))}, JSON.stringify(process.argv.slice(2)));
console.error('registry says no');
process.exit(${exitCode});`,
  );
  const path = join(folder, 'bin');
  mkdirSync(path);
  writeFileSync(
    join(path, 'npm.cmd'),
    `@"${process.execPath}" "${script}" %*\r\n`,
  );
  writeFileSync(
    join(path, 'npm'),
    `#!/bin/sh\nexec "${process.execPath}" "${script}" "$@"\n`,
  );
  chmodSync(join(path, 'npm'), 0o755);
  // Windows calls it Path, and two names with other letter cases conflict.
  const name = Object.keys(process.env).find((key) => /^path$/i.test(key));
  return { [name]: `${path}${delimiter}${process.env[name]}` };
}

/** The package.json of an installed package, for `createApp()`. */
export function installed(name, version, peerDependencies = {}) {
  return {
    [`node_modules/${name}/package.json`]: JSON.stringify({
      name,
      version,
      peerDependencies,
    }),
  };
}

/** A package.json for the app with these packages. */
export function dependsOn(...names) {
  return {
    'package.json': JSON.stringify({
      name: 'shop',
      packageManager: 'npm@11.0.0',
      dependencies: Object.fromEntries(
        ['@angular/core', '@angular/common', ...names].map((name) => [
          name,
          '*',
        ]),
      ),
    }),
  };
}

/** An app that `neural init` has set up. */
export function createUiApp(t, files = {}) {
  const app = createApp(t, {
    ...dependsOn('@neuralangular/angular-ui'),
    ...files,
  });
  neural(['init', '--yes', '--skip-install'], app.folder);
  return app;
}

/** What the CLI asks for: a Neural package with the version of the workspace. */
export function spec(id) {
  const file = new URL(`../../${id}/package.json`, import.meta.url);
  const { name, version } = JSON.parse(readFileSync(file, 'utf8'));
  return `${name}@^${version}`;
}
