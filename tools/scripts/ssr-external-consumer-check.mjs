import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = process.cwd();
const tempRoot = mkdtempSync(join(tmpdir(), 'neural-ssr-external-'));
const fixtureSource = join(root, 'fixtures/external-angular-ssr-consumer');
const fixtureTarget = join(tempRoot, 'consumer');
const packDir = join(tempRoot, 'pack');

mkdirSync(packDir, { recursive: true });
cpSync(fixtureSource, fixtureTarget, { recursive: true });

try {
  const npmVersion = process.env['SSR_EXTERNAL_USE_NPM'];
  const packageSpec = npmVersion
    ? npmVersion === '1' || npmVersion === 'true'
      ? 'latest'
      : npmVersion
    : createLocalPackageSpec(packDir);

  const packageJsonPath = join(fixtureTarget, 'package.json');
  const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
  packageJson.dependencies['@neuralangular/angular-ssr'] = packageSpec;
  applyRequestedToolchain(packageJson);
  writeFileSync(packageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`);

  run(
    'pnpm',
    [
      'install',
      '--ignore-workspace',
      '--no-frozen-lockfile',
      '--config.strict-dep-builds=false',
    ],
    fixtureTarget,
  );
  run(
    process.execPath,
    [
      join(fixtureTarget, 'node_modules/typescript/bin/tsc'),
      '-p',
      'tsconfig.json',
      '--noEmit',
    ],
    fixtureTarget,
  );
  run(
    process.execPath,
    [join(fixtureTarget, 'node_modules/@angular/cli/bin/ng.js'), 'build'],
    fixtureTarget,
  );

  // The server entry is bundled for the server only.
  const browserOutput = join(
    fixtureTarget,
    'dist/external-angular-ssr-consumer/browser',
  );
  for (const file of listFiles(browserOutput)) {
    if (readFileSync(file, 'utf8').includes('neural:server-only-module')) {
      throw new Error(`Server-only code reached the browser build: ${file}`);
    }
  }

  console.log(
    `Neural SSR external consumer check passed using ${packageLabel(packageSpec)}${toolchainLabel()}.`,
  );
} finally {
  if (!process.env['SSR_KEEP_EXTERNAL_FIXTURE']) {
    rmSync(tempRoot, { recursive: true, force: true });
  }
}

function packageLabel(packageSpec) {
  return packageSpec.startsWith('file:')
    ? packageSpec
    : `@neuralangular/angular-ssr@${packageSpec}`;
}

function applyRequestedToolchain(packageJson) {
  const angularVersion = process.env['SSR_EXTERNAL_ANGULAR_VERSION'];
  const typescriptVersion = process.env['SSR_EXTERNAL_TYPESCRIPT_VERSION'];

  if (angularVersion) {
    for (const dependencyGroup of ['dependencies', 'devDependencies']) {
      for (const dependency of Object.keys(
        packageJson[dependencyGroup] ?? {},
      )) {
        if (dependency.startsWith('@angular/')) {
          packageJson[dependencyGroup][dependency] = angularVersion;
        }
      }
    }
  }

  if (typescriptVersion) {
    packageJson.devDependencies['typescript'] = typescriptVersion;
  }
}

function toolchainLabel() {
  const angularVersion = process.env['SSR_EXTERNAL_ANGULAR_VERSION'];
  const typescriptVersion = process.env['SSR_EXTERNAL_TYPESCRIPT_VERSION'];

  if (!angularVersion && !typescriptVersion) {
    return '';
  }

  return ` with Angular ${angularVersion ?? 'fixture default'} and TypeScript ${typescriptVersion ?? 'fixture default'}`;
}

function createLocalPackageSpec(destination) {
  run(
    'pnpm',
    ['--dir', 'packages/ssr', 'pack', '--pack-destination', destination],
    root,
  );
  const tarball = readdirSync(destination).find((entry) =>
    entry.endsWith('.tgz'),
  );

  if (!tarball) {
    throw new Error('Expected pnpm pack to create a Neural SSR tarball.');
  }

  return `file:${resolve(destination, tarball).replaceAll('\\', '/')}`;
}

function run(command, args, cwd) {
  const result =
    process.platform === 'win32'
      ? spawnSync(
          'cmd.exe',
          ['/d', '/s', '/c', [command, ...args].map(quoteCmdArg).join(' ')],
          {
            cwd,
            env: process.env,
            stdio: 'inherit',
          },
        )
      : spawnSync(command, args, {
          cwd,
          env: process.env,
          stdio: 'inherit',
        });

  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} failed with exit code ${result.status ?? result.error?.message}.`,
    );
  }
}

function quoteCmdArg(value) {
  if (!/[\s"]/u.test(value)) {
    return value;
  }

  return `"${value.replaceAll('"', '\\"')}"`;
}

function listFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}
