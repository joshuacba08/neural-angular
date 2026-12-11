import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import {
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
      `if (options.allowedHosts?.[0] !== 'external.vercel.app') throw new Error('Adapter package missing');\n` +
      `import { scanNeuralPublicOutput } from '@neuralangular/angular-adapters/security';\n` +
      `import { runNeuralVerify, createNeuralCanary } from '@neuralangular/angular-adapters/verify';\n` +
      `if (typeof scanNeuralPublicOutput !== 'function' || typeof runNeuralVerify !== 'function') throw new Error('security or verify export missing');\n` +
      `if (!createNeuralCanary('X').value.startsWith('nvc')) throw new Error('verify export broken');\n`,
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
  // Start a fresh Node process to exercise the build export without Angular initialization.
  mkdirSync(join(consumer, 'dist/browser'), { recursive: true });
  mkdirSync(join(consumer, 'dist/server'), { recursive: true });
  writeFileSync(
    join(consumer, 'dist/browser/index.html'),
    '<main>Consumer</main>',
  );
  writeFileSync(
    join(consumer, 'dist/server/server.mjs'),
    'export default () => {};',
  );
  writeFileSync(
    join(consumer, 'build-check.mjs'),
    `
    import assert from 'node:assert/strict';
    import { readFileSync } from 'node:fs';
    import { join } from 'node:path';
    import { buildNeuralVercelOutput } from '@neuralangular/angular-adapters/vercel/build';
    const result = buildNeuralVercelOutput({ inputPath: 'dist', runtime: 'nodejs24.x' });
    const settings = JSON.parse(readFileSync(join(result.functionPath, '.vc-config.json'), 'utf8'));
    assert.equal(settings.runtime, 'nodejs24.x');
    assert.equal(readFileSync(join(result.staticPath, 'index.html'), 'utf8'), '<main>Consumer</main>');
  `,
  );
  run('node', ['build-check.mjs'], consumer);
  writeFileSync(
    join(consumer, 'build-types.ts'),
    `
    import { buildNeuralVercelOutput, type NeuralVercelBuildOptions } from '@neuralangular/angular-adapters/vercel/build';
    const options: NeuralVercelBuildOptions = { inputPath: 'dist', runtime: 'nodejs26.x', maxDuration: 'max' };
    const outputPath: string = buildNeuralVercelOutput(options).outputPath;
    // @ts-expect-error Edge is not a Node.js function runtime.
    buildNeuralVercelOutput({ ...options, runtime: 'edge' });
  `,
  );
  run(
    process.execPath,
    [
      join(root, 'node_modules/typescript/bin/tsc'),
      '--noEmit',
      '--strict',
      '--module',
      'nodenext',
      '--skipLibCheck',
      'build-types.ts',
    ],
    consumer,
  );
  run(
    'pnpm',
    [
      'exec',
      'neural-vercel-build',
      '--input',
      'dist',
      '--runtime',
      'nodejs26.x',
    ],
    consumer,
  );
  const installedConfig = join(
    consumer,
    '.vercel/output/functions/ssr.func/.vc-config.json',
  );
  assert.equal(
    JSON.parse(readFileSync(installedConfig, 'utf8')).runtime,
    'nodejs26.x',
  );
  checkInstalledSecurityBins(consumer);
  console.log('Neural adapters external consumer check passed.');
} finally {
  if (!process.env.SSR_KEEP_EXTERNAL_FIXTURE) {
    rmSync(tempRoot, { force: true, recursive: true });
  }
}

/**
 * Runs neural-secret-scan and neural-verify from the installed tarball, so a
 * wrong "bin" or "files" entry fails here, and neural-verify against a small
 * server that imports the installed @neuralangular/angular-ssr/server.
 */
function checkInstalledSecurityBins(consumer) {
  assert.equal(
    runStatus('pnpm', ['exec', 'neural-secret-scan', 'dist/browser'], consumer),
    0,
  );
  writeFileSync(join(consumer, 'dist/browser/.env'), 'API_KEY=x\n');
  assert.equal(
    runStatus('pnpm', ['exec', 'neural-secret-scan', 'dist/browser'], consumer),
    1,
  );
  rmSync(join(consumer, 'dist/browser/.env'));

  const app = join(consumer, 'verify-app');
  mkdirSync(join(app, 'dist/browser'), { recursive: true });
  mkdirSync(join(app, 'dist/server'), { recursive: true });
  writeFileSync(join(app, 'dist/browser/index.html'), '<main>App</main>');
  writeFileSync(
    join(app, 'dist/server/server.mjs'),
    `
    import { createServer } from 'node:http';
    import {
      defineNeuralApiRoute,
      defineNeuralServerEnv,
      neuralEnv,
      toNeuralNodeHandler,
    } from '@neuralangular/angular-ssr/server';
    const env = defineNeuralServerEnv({ APP_API_KEY: neuralEnv.secret({ minLength: 20 }) });
    if (process.env.LEAK === '1') console.log('key', env.APP_API_KEY.reveal());
    const echo = toNeuralNodeHandler(
      defineNeuralApiRoute({
        name: 'echo',
        methods: ['POST'],
        rateLimit: { limit: 50, windowMs: 60000 },
        handler: ({ body }) => ({ echo: body }),
      }),
    );
    createServer((request, response) => {
      if (request.url.startsWith('/api/echo')) return void echo(request, response);
      response.writeHead(request.url === '/' ? 200 : 404, {
        'content-type': 'text/html',
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
      });
      response.end('<main>App</main>');
    }).listen(Number(process.env.PORT));
  `,
  );
  writeFileSync(
    join(app, 'neural.verify.json'),
    JSON.stringify({
      project: 'dist',
      api: [{ path: '/api/echo', method: 'POST', body: { text: 'hi' } }],
    }),
  );
  const verify = [
    'exec',
    'neural-verify',
    '--config',
    'verify-app/neural.verify.json',
    '--strict',
  ];
  assert.equal(runStatus('pnpm', verify, consumer), 0);
  assert.equal(runStatus('pnpm', verify, consumer, { LEAK: '1' }), 1);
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
  if (runStatus(command, args, cwd) !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed.`);
  }
}

function runStatus(command, args, cwd, env = {}) {
  const options = { cwd, env: { ...process.env, ...env }, stdio: 'inherit' };
  const result =
    process.platform === 'win32'
      ? spawnSync(
          'cmd.exe',
          ['/d', '/s', '/c', [command, ...args].map(quote).join(' ')],
          options,
        )
      : spawnSync(command, args, options);
  return result.status;
}

function quote(value) {
  return /[\s"]/u.test(value) ? `"${value.replaceAll('"', '\\"')}"` : value;
}
