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
