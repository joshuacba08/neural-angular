import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const here = import.meta.dirname;
const api = process.argv.includes('--api')
  ? join(here, '../../packages/api')
  : undefined;
const require = createRequire(join(api ?? here, 'package.json'));
const read = (path) => readFileSync(path, 'utf8');
const temp = join(api ?? here, 'tmp');
mkdirSync(temp, { recursive: true });
const work = mkdtempSync(join(temp, 'probe-'));
const src = join(work, 'probe');
const app = join(work, 'consumer');
const pkg = join(app, 'node_modules/@probe/product');
const tool = (name, bin) =>
  join(dirname(require.resolve(name + '/package.json')), 'bin', bin);
const tsc = tool('typescript', 'tsc');
const cli = tool('@angular/cli', 'ng.js');
let installed;
const opts = {
  stdio: 'inherit',
  timeout: 60000,
  windowsHide: true,
  env: { ...process.env, NG_CLI_ANALYTICS: 'false' },
};

function pack(variant) {
  const contracts = read(
    api ? join(api, 'tests/product.ts') : join(here, 'probe/contracts.ts'),
  );
  writeFileSync(
    join(src, 'contracts.ts'),
    variant === 'mini' ? contracts : contracts.replace('zod/mini', 'zod'),
  );
  execFileSync(
    process.execPath,
    [
      tsc,
      '--ignoreConfig',
      '--strict',
      '--skipLibCheck',
      '--module',
      'NodeNext',
      '--target',
      'ES2022',
      '--declaration',
      '--outDir',
      'dist',
      'contracts.ts',
      'server.ts',
    ],
    { ...opts, cwd: src },
  );
  extractPackage(src, pkg);
}

// Resolve the actual ESM exports in both the producer and the Angular app.
function extractPackage(cwd, destination) {
  const args = [
    'pack',
    '--offline',
    '--ignore-scripts',
    '--silent',
    '--pack-destination',
    relative(cwd, work),
  ];
  if (process.platform === 'win32') {
    execFileSync('cmd.exe', ['/d', '/c', 'npm', ...args], {
      ...opts,
      cwd,
    });
  } else {
    execFileSync('npm', args, { ...opts, cwd });
  }
  mkdirSync(destination, { recursive: true });
  const { name, version } = JSON.parse(read(join(cwd, 'package.json')));
  // Relative paths: GNU tar on Windows reads "C:" as a remote host.
  execFileSync(
    'tar',
    [
      '-xzf',
      name.replace('@', '').replace('/', '-') + '-' + version + '.tgz',
      '--strip-components=1',
      '-C',
      relative(work, destination).replaceAll('\\', '/'),
    ],
    { ...opts, cwd: work },
  );
}

function measure(variant) {
  const client = api && variant !== 'baseline';
  const main = read(
    join(here, client ? 'consumer/api-main.ts' : 'consumer/main.ts'),
  );
  writeFileSync(
    join(app, 'main.ts'),
    variant === 'baseline'
      ? main.replace('@probe/product/contracts', './baseline')
      : main,
  );
  execFileSync(process.execPath, [cli, 'build'], { ...opts, cwd: app });
  const { outputs } = JSON.parse(read(join(app, 'dist/browser-stats.json')));
  let bytes = 0;
  let gzip = 0;
  const modules = new Set();
  for (const [name, output] of Object.entries(outputs)) {
    if (!name.endsWith('.js')) continue;
    const js = readFileSync(join(app, 'dist/browser', name));
    bytes += js.length;
    gzip += gzipSync(js, { level: 9 }).length;
    assert(!js.includes('neural:server-only-module'));
    for (const [file, info] of Object.entries(output.inputs)) {
      if (info.bytesInOutput > 0) modules.add(file.replaceAll('\\', '/'));
    }
  }
  assert(bytes > 0);
  const inputs = [...modules].sort();
  const bundled = inputs.join('\n');
  assert.doesNotMatch(
    bundled,
    /@probe\/product\/dist\/server|angular-api\/dist\/server|node:crypto|\/express\/|angular-ssr|@standard-schema\/spec/,
  );
  assert.equal(
    bundled.includes('@probe/product/dist/contracts.js'),
    variant !== 'baseline',
  );
  assert.equal(bundled.includes('/zod/'), variant !== 'baseline');
  assert.equal(bundled.includes('@neuralangular/angular-api/dist/'), !!client);
  assert.equal(
    bundled.includes('@neuralangular/angular-api/dist/angular/'),
    !!client,
  );
  if (variant !== 'baseline')
    assert(bundled.includes('/zod/v4/' + variant + '/'));
  if (process.argv.includes('--modules')) console.log(inputs.join('\n'));
  return { variant, bytes, gzip, modules: inputs.length };
}

try {
  console.log('Probe', process.pid, work, process.version);
  for (const name of [
    '@angular/core',
    '@angular/cli',
    'typescript',
    'express',
    'zod',
    '@playwright/test',
  ]) {
    console.log(name, require(name + '/package.json').version);
  }
  cpSync(join(here, 'probe'), src, { recursive: true });
  cpSync(join(here, 'consumer'), app, { recursive: true });
  cpSync(join(here, 'product.json'), join(app, 'product.json'));
  if (api) {
    // A local package boundary prevents self-resolution to the workspace package.
    writeFileSync(
      join(work, 'package.json'),
      '{"private":true,"type":"module"}',
    );
    installed = join(work, 'node_modules/@neuralangular/angular-api');
    extractPackage(api, installed);
    cpSync(join(api, 'tests/types.ts'), join(app, 'types.ts'));
    const examples = [
      ...read(join(installed, 'README.md')).matchAll(
        /```ts\r?\n([\s\S]*?)```/g,
      ),
    ];
    assert.ok(
      examples.length > 0,
      'Missing TypeScript examples in the package README',
    );
    writeFileSync(
      join(app, 'readme.ts'),
      examples.map((match) => match[1]).join('\n'),
    );
  }
  pack('mini');
  execFileSync(
    process.execPath,
    [
      tsc,
      '--ignoreConfig',
      '--strict',
      '--noEmit',
      '--skipLibCheck',
      '--module',
      'NodeNext',
      '--target',
      'ES2022',
      'types.ts',
      ...(api ? ['readme.ts'] : []),
    ],
    { ...opts, cwd: app },
  );
  if (api) {
    // The packed server entry answers with the contract packed by the consumer.
    writeFileSync(
      join(app, 'server.mjs'),
      `import assert from 'node:assert/strict';
import { defineHandler } from '@neuralangular/angular-api/server';
import { product } from '@probe/product/contracts';
const route = defineHandler(product, {
  handler: ({ params }) => ({ id: params.id, name: 'Notebook', price: 12.5 }),
});
const response = await route.fetch(new Request('http://x/api/products/42'));
assert.equal(response.status, 200);
assert.equal((await response.json()).id, '42');
console.log('PASS packed server entry');
`,
    );
    execFileSync(process.execPath, ['server.mjs'], { ...opts, cwd: app });

    // The packed command reads a contract that only has declarations.
    mkdirSync(join(app, 'src/server'), { recursive: true });
    writeFileSync(
      join(app, 'src/server/product.api.ts'),
      `import { defineHandler } from '@neuralangular/angular-api/server';
import { product } from '@probe/product/contracts';
export const readProduct = defineHandler(product, {
  handler: ({ params }) => ({ id: params.id, name: 'Notebook', price: 12.5 }),
});
`,
    );
    writeFileSync(
      join(app, 'tsconfig.api.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          target: 'ES2022',
          module: 'preserve',
          moduleResolution: 'bundler',
          skipLibCheck: true,
          noEmit: true,
          types: [],
        },
        include: ['src/server/**/*.ts'],
      }),
    );
    const { bin } = JSON.parse(read(join(installed, 'package.json')));
    execFileSync(
      process.execPath,
      [join(installed, bin['neural-api']), '--project', 'tsconfig.api.json'],
      { ...opts, cwd: app },
    );
    const catalog = JSON.parse(read(join(app, 'src/server/api.catalog.json')));
    assert.deepEqual(
      catalog.operations.map(({ method, path }) => method + ' ' + path),
      ['GET /api/products/:id'],
    );
    execFileSync(process.execPath, [tsc, '-p', 'tsconfig.api.json'], {
      ...opts,
      cwd: app,
    });
    console.log('PASS packed neural-api command');
  }
  const baseline = measure('baseline');
  const mini = measure('mini');
  execFileSync(process.execPath, ['reference.mjs'], { ...opts, cwd: app });
  const results = [baseline, mini];
  if (!api) {
    pack('classic');
    results.push(measure('classic'));
  }
  console.table(
    results.map((row) => ({
      ...row,
      delta: row.bytes - baseline.bytes,
      deltaGzip: row.gzip - baseline.gzip,
    })),
  );
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 3 });
}
