import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import '@angular/compiler';

const adapters = await import(
  pathToFileURL(resolve('packages/adapters/dist/index.js')).href
);

assert.equal(typeof adapters.buildNeuralVercelOutput, 'function');
assert.equal(typeof adapters.createNeuralVercelNodeHandler, 'function');
assert.equal(typeof adapters.createNeuralVercelRuntimeOptions, 'function');

const runtime = adapters.createNeuralVercelRuntimeOptions({
  VERCEL: '1',
  VERCEL_URL: 'preview-neural.vercel.app',
  VERCEL_PROJECT_PRODUCTION_URL: 'neural.example.com',
  NEURAL_ALLOWED_HOSTS: 'custom.example.com, https://api.example.com/',
});
assert.deepEqual(runtime.allowedHosts, [
  'custom.example.com',
  'api.example.com',
  'preview-neural.vercel.app',
  'neural.example.com',
]);
assert.equal(runtime.canonicalOrigin, 'https://neural.example.com');
assert.deepEqual(runtime.trustProxyHeaders, {
  headers: ['x-forwarded-host', 'x-forwarded-proto'],
});

const domains = new Map([
  ['argentina.example', { locales: ['es-AR'] }],
  ['canada.example', { locales: ['en-CA'] }],
]);
const multiDomainEnvironment = {
  VERCEL: '1',
  VERCEL_URL: 'preview-neural.vercel.app',
  VERCEL_PROJECT_PRODUCTION_URL: 'argentina.example',
};
const multiDomain = adapters.createNeuralVercelRuntimeOptions(
  multiDomainEnvironment,
  { domains },
);
assert.equal(multiDomain.domains, domains);
assert.deepEqual(multiDomain.allowedHosts, [...domains.keys()]);
assert.equal(multiDomain.canonicalOrigin, undefined);
const explicit = adapters.createNeuralVercelRuntimeOptions(
  { ...multiDomainEnvironment, NEURAL_ALLOWED_HOSTS: 'canada.example' },
  { domains, canonicalOrigin: 'https://canada.example' },
);
assert.deepEqual(explicit.allowedHosts, ['canada.example']);
assert.equal(explicit.canonicalOrigin, 'https://canada.example');

const publicResponse = adapters.applyNeuralVercelCacheHeaders(
  new Response('public', {
    headers: {
      'Cache-Control': 'public, max-age=0, s-maxage=300',
    },
  }),
);
assert.equal(
  publicResponse.headers.get('Vercel-CDN-Cache-Control'),
  'public, max-age=0, s-maxage=300',
);
const privateResponse = adapters.applyNeuralVercelCacheHeaders(
  new Response('private', {
    headers: { 'Cache-Control': 'private, no-store' },
  }),
);
assert.equal(privateResponse.headers.has('Vercel-CDN-Cache-Control'), false);
const shared = 'public, max-age=0, s-maxage=300';
for (const headers of [
  { 'Set-Cookie': 'session=test' },
  { Vary: 'Accept-Encoding, COOKIE' },
  { Vary: '*' },
  { 'CDN-Cache-Control': 'no-store' },
  { 'Vercel-CDN-Cache-Control': 'max-age=60' },
  { 'Cache-Control': 'public, s-maxage=300, no-cache' },
  { 'Cache-Control': 'not-public, s-maxage=300' },
  { 'Cache-Control': 'public, s-maxage=3s' },
  { 'Cache-Control': 'public, s-maxage=60, s-maxage=120' },
  { 'Cache-Control': 'custom="a,public,s-maxage=60,b"' },
]) {
  const response = new Response('unchanged', {
    headers: { 'Cache-Control': shared, ...headers },
  });
  assert.equal(adapters.applyNeuralVercelCacheHeaders(response), response);
}
const failed = new Response('error', {
  status: 500,
  headers: { 'Cache-Control': shared },
});
assert.equal(adapters.applyNeuralVercelCacheHeaders(failed), failed);
assert.equal(await publicResponse.text(), 'public');

const tempRoot = mkdtempSync(join(tmpdir(), 'neural-vercel-adapter-'));
const input = join(tempRoot, 'angular-dist');
const output = join(tempRoot, '.vercel', 'output');
const secret = 'NEURAL_SECRET_SENTINEL_DO_NOT_BUNDLE';

try {
  mkdirSync(join(input, 'browser', 'docs'), { recursive: true });
  mkdirSync(join(input, 'server'), { recursive: true });
  writeFileSync(join(input, 'browser', 'index.html'), '<h1>Neural</h1>');
  writeFileSync(join(input, 'browser', 'docs', 'index.html'), '<h1>Docs</h1>');
  writeFileSync(
    join(input, 'server', 'server.mjs'),
    'export default async function handler() {}\n',
  );
  process.env.NEURAL_API_SECRET = secret;

  const result = adapters.buildNeuralVercelOutput({
    inputPath: input,
    outputPath: output,
    maxDuration: 30,
    regions: ['hnd1'],
  });
  assert.equal(result.outputPath, output);
  assert.equal(
    readFileSync(join(output, 'static', 'docs', 'index.html'), 'utf8'),
    '<h1>Docs</h1>',
  );

  const config = JSON.parse(readFileSync(join(output, 'config.json'), 'utf8'));
  assert.equal(config.version, 3);
  const immutable = new RegExp(config.routes[0].src);
  assert.match('/main-R4JZC7AB.js', immutable);
  assert.match('/media/inter.0123456789abcdef.woff2', immutable);
  assert.doesNotMatch('/ngsw-worker.js', immutable);
  assert.doesNotMatch('/styles.css', immutable);
  assert.deepEqual(config.routes.at(-2), { handle: 'filesystem' });
  assert.deepEqual(config.routes.at(-1), { src: '/.*', dest: '/ssr' });

  const functionConfig = JSON.parse(
    readFileSync(
      join(output, 'functions', 'ssr.func', '.vc-config.json'),
      'utf8',
    ),
  );
  assert.equal(functionConfig.runtime, 'nodejs22.x');
  assert.equal(functionConfig.handler, 'server.mjs');
  assert.equal(functionConfig.maxDuration, 30);
  assert.deepEqual(functionConfig.regions, ['hnd1']);

  const cli = resolve('packages/adapters/dist/bin/neural-vercel-build.js');
  function runCli(args) {
    const run = spawnSync(process.execPath, [cli, ...args], {
      cwd: tempRoot,
      encoding: 'utf8',
      timeout: 10000,
    });
    if (run.error) throw run.error;
    return run;
  }
  const help = runCli(['--help']);
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /--runtime/);
  const cliOutput = join(tempRoot, 'CLI output');
  const cliBuild = runCli([
    '--input',
    input,
    '--output',
    cliOutput,
    '--runtime=nodejs24.x',
    '--max-duration=max',
    '--regions',
    'iad1, hnd1,iad1',
    '--memory',
    '1024',
    '--json',
  ]);
  assert.equal(cliBuild.status, 0, cliBuild.stderr);
  const paths = JSON.parse(cliBuild.stdout);
  const cliConfig = join(paths.functionPath, '.vc-config.json');
  const snapshot = readFileSync(cliConfig, 'utf8');
  const settings = JSON.parse(snapshot);
  assert.equal(paths.outputPath, cliOutput);
  assert.equal(settings.runtime, 'nodejs24.x');
  assert.equal(settings.maxDuration, 'max');
  assert.equal(settings.memory, 1024);
  assert.deepEqual(settings.regions, ['iad1', 'hnd1']);

  for (const [args, expected] of [
    [['--runtme', 'nodejs24.x'], /Unknown option.*runtme/i],
    [['--runtime', 'nodejs18.x'], /Expected a Vercel runtime/],
    [['--runtime', 'nodejs22.x', '--runtime=nodejs24.x'], /Duplicate option/],
    [['--regions', 'iad1,,hnd1'], /region/],
    [['--memory', '0'], /positive integer/],
  ]) {
    const rejected = runCli(['--input', input, '--output', cliOutput, ...args]);
    assert.equal(rejected.status, 1);
    assert.match(rejected.stderr, expected);
    assert.equal(rejected.stdout, '');
    assert.equal(readFileSync(cliConfig, 'utf8'), snapshot);
  }
  const programmatic = adapters.buildNeuralVercelOutput({
    inputPath: input,
    outputPath: cliOutput,
    runtime: 'nodejs26.x',
  });
  assert.equal(
    JSON.parse(
      readFileSync(join(programmatic.functionPath, '.vc-config.json'), 'utf8'),
    ).runtime,
    'nodejs26.x',
  );
  assert.throws(
    () =>
      adapters.buildNeuralVercelOutput({
        inputPath: input,
        outputPath: cliOutput,
        runtime: 'edge',
      }),
    /Expected a Vercel runtime/,
  );

  for (const file of listFiles(output)) {
    assert.equal(
      readFileSync(file, 'utf8').includes(secret),
      false,
      `Secret leaked into ${file}`,
    );
  }

  assert.throws(
    () =>
      adapters.buildNeuralVercelOutput({
        inputPath: input,
        outputPath: input,
      }),
    /unsafe Vercel output path/,
  );
  for (const destination of [
    join(input, 'browser'),
    join(input, 'server', 'nested'),
    tempRoot,
  ]) {
    assert.throws(
      () =>
        adapters.buildNeuralVercelOutput({
          inputPath: input,
          outputPath: destination,
        }),
      /unsafe Vercel output path/,
    );
  }
  for (const handler of [
    '../browser/index.html',
    join(input, 'server', 'server.mjs'),
    '.',
  ]) {
    assert.throws(
      () =>
        adapters.buildNeuralVercelOutput({
          inputPath: input,
          outputPath: output,
          handler,
        }),
      /relative path/,
    );
  }
  // Force a write failure after copying the server bundle.
  const conflicting = join(input, 'server', '.vc-config.json');
  mkdirSync(conflicting);
  writeFileSync(join(input, 'browser', 'index.html'), '<h1>Updated</h1>');
  assert.throws(
    () =>
      adapters.buildNeuralVercelOutput({
        inputPath: input,
        outputPath: output,
      }),
    /EISDIR|EPERM|EEXIST|EACCES/,
  );
  assert.equal(
    readFileSync(join(output, 'static/index.html'), 'utf8'),
    '<h1>Neural</h1>',
  );
  assert.deepEqual(readdirSync(join(tempRoot, '.vercel')), ['output']);
  renameSync(conflicting, join(input, 'server', 'nested'));
  adapters.buildNeuralVercelOutput({
    inputPath: input,
    outputPath: output,
    handler: './server.mjs',
  });
  assert.equal(
    readFileSync(join(output, 'static/index.html'), 'utf8'),
    '<h1>Updated</h1>',
  );
  const unrelated = join(tempRoot, 'unrelated');
  mkdirSync(unrelated);
  writeFileSync(join(unrelated, 'config.json'), '{"version":1}');
  assert.throws(
    () =>
      adapters.buildNeuralVercelOutput({
        inputPath: input,
        outputPath: unrelated,
      }),
    /non-Vercel directory/,
  );
  assert.equal(
    readFileSync(join(unrelated, 'config.json'), 'utf8'),
    '{"version":1}',
  );
  assert.deepEqual(readdirSync(join(tempRoot, '.vercel')), ['output']);
} finally {
  delete process.env.NEURAL_API_SECRET;
  rmSync(tempRoot, { force: true, recursive: true });
}

console.log('Neural Angular adapters package tests passed.');

function listFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}
