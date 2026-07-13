import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve('.vercel/output');
const secret = process.env.NEURAL_API_SECRET;
const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'));
const functionConfig = JSON.parse(
  readFileSync(join(root, 'functions/ssr.func/.vc-config.json'), 'utf8'),
);

assert.equal(config.version, 3);
assert.deepEqual(config.routes.at(-2), { handle: 'filesystem' });
assert.deepEqual(config.routes.at(-1), { src: '/.*', dest: '/ssr' });
assert.equal(functionConfig.runtime, 'nodejs22.x');
assert.equal(functionConfig.handler, 'server.mjs');
assert.ok(
  readFileSync(join(root, 'static/index.html'), 'utf8').includes('<app-root'),
);

if (secret) {
  for (const file of listFiles(join(root, 'static'))) {
    assert.equal(
      readFileSync(file).includes(Buffer.from(secret)),
      false,
      `Secret leaked into public Vercel asset ${file}`,
    );
  }
  assert.equal(
    readFileSync(join(root, 'config.json'), 'utf8').includes(secret),
    false,
  );
  assert.equal(
    readFileSync(
      join(root, 'functions/ssr.func/.vc-config.json'),
      'utf8',
    ).includes(secret),
    false,
  );
}

console.log('Neural Angular Vercel output check passed.');

function listFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? listFiles(path) : [path];
  });
}
