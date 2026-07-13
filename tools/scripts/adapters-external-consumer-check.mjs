import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = process.cwd();
const tempRoot = mkdtempSync(join(tmpdir(), 'neural-adapters-external-'));
const packDir = join(tempRoot, 'pack');
const consumer = join(tempRoot, 'consumer');

try {
  mkdirSync(packDir, { recursive: true });
  mkdirSync(consumer, { recursive: true });
  const ssrTarball = pack('packages/ssr', 'angular-ssr', packDir);
  const adaptersTarball = pack(
    'packages/adapters',
    'angular-adapters',
    packDir,
  );

  writeFileSync(
    join(consumer, 'package.json'),
    `${JSON.stringify(
      {
        name: 'external-neural-vercel-consumer',
        private: true,
        type: 'module',
        dependencies: {
          '@angular/common': '22.0.1',
          '@angular/compiler': '22.0.1',
          '@angular/core': '22.0.1',
          '@angular/platform-browser': '22.0.1',
          '@angular/platform-server': '22.0.1',
          '@angular/router': '22.0.1',
          '@angular/ssr': '22.0.1',
          '@neuralangular/angular-adapters': `file:${slash(adaptersTarball)}`,
          '@neuralangular/angular-ssr': `file:${slash(ssrTarball)}`,
          rxjs: '^7.8.2',
          tslib: '^2.3.0',
        },
      },
      null,
      2,
    )}\n`,
  );
  writeFileSync(
    join(consumer, 'check.mjs'),
    `import '@angular/compiler';\n` +
      `import { provideNeuralServerRuntime } from '@neuralangular/angular-ssr';\n` +
      `import { createNeuralVercelRuntimeOptions } from '@neuralangular/angular-adapters/vercel';\n` +
      `if (typeof provideNeuralServerRuntime !== 'function') throw new Error('SSR package missing');\n` +
      `const options = createNeuralVercelRuntimeOptions({ VERCEL: '1', VERCEL_URL: 'external.vercel.app' });\n` +
      `if (options.allowedHosts?.[0] !== 'external.vercel.app') throw new Error('Adapter package missing');\n`,
  );

  run(
    'pnpm',
    [
      'install',
      '--ignore-workspace',
      '--no-frozen-lockfile',
      '--config.strict-dep-builds=false',
    ],
    consumer,
  );
  run('node', ['check.mjs'], consumer);
  console.log('Neural adapters external consumer check passed.');
} finally {
  if (!process.env.SSR_KEEP_EXTERNAL_FIXTURE) {
    rmSync(tempRoot, { force: true, recursive: true });
  }
}

function pack(packagePath, marker, destination) {
  run(
    'pnpm',
    ['--dir', packagePath, 'pack', '--pack-destination', destination],
    root,
  );
  const tarball = readdirSync(destination).find(
    (entry) => entry.includes(marker) && entry.endsWith('.tgz'),
  );
  if (!tarball) {
    throw new Error(`Expected a ${marker} tarball.`);
  }
  return resolve(destination, tarball);
}

function slash(value) {
  return value.replaceAll('\\', '/');
}

function run(command, args, cwd) {
  const result =
    process.platform === 'win32'
      ? spawnSync(
          'cmd.exe',
          ['/d', '/s', '/c', [command, ...args].map(quote).join(' ')],
          { cwd, env: process.env, stdio: 'inherit' },
        )
      : spawnSync(command, args, {
          cwd,
          env: process.env,
          stdio: 'inherit',
        });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed.`);
  }
}

function quote(value) {
  return /[\s"]/u.test(value) ? `"${value.replaceAll('"', '\\"')}"` : value;
}
