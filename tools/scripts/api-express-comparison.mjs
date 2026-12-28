// HU-API-005. Compares the two product pages of examples/angular-ssr: what a
// change breaks, what is repeated and what the browser downloads. Changes are
// applied in memory. It fails if a diagnostic or a guarantee disappears.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import {
  createCompilerHost,
  createProgram,
  readConfiguration,
} from '@angular/compiler-cli';

const example = resolve('examples/angular-ssr');
const src = join(example, 'src');
const posix = (path) => path.replaceAll('\\', '/');
const read = (path) => readFileSync(join(src, path), 'utf8');

const contract = 'contracts/products.contract.ts';
const schema = 'comparison/express-product.schema.ts';
const versions = {
  contract: {
    files: [
      contract,
      'server/get-product.api.ts',
      'app/contract-product.page.ts',
    ],
    url: '/api/products',
    selector: 'example-contract-product-page',
  },
  express: {
    files: [
      schema,
      'comparison/express-product.route.ts',
      'comparison/express-product.page.ts',
    ],
    url: '/api/express/products',
    selector: 'example-express-product-page',
  },
};

const config = readConfiguration(join(example, 'tsconfig.typecheck.json'));
assert.deepEqual(config.errors, []);
const options = { ...config.options, noEmit: true };
let previous;

/** Files with TypeScript or template errors after replacing some sources. */
function diagnose(edits) {
  const sources = new Map();
  for (const [file, from, to] of edits) {
    const path = posix(join(src, file));
    const source = sources.get(path) ?? read(file);
    assert.ok(source.includes(from), `${file} no longer contains ${from}`);
    sources.set(path, source.replaceAll(from, to));
  }
  const host = createCompilerHost({ options });
  const readFile = host.readFile.bind(host);
  host.readFile = (path) => sources.get(posix(resolve(path))) ?? readFile(path);
  const getSourceFile = host.getSourceFile.bind(host);
  const cache = (previous ??= new Map());
  host.getSourceFile = (path, ...rest) => {
    if (sources.has(posix(resolve(path)))) return getSourceFile(path, ...rest);
    if (!cache.has(path)) cache.set(path, getSourceFile(path, ...rest));
    return cache.get(path);
  };
  const program = createProgram({ rootNames: config.rootNames, options, host });
  const files = [
    ...program.getTsSemanticDiagnostics(),
    ...program.getNgStructuralDiagnostics(),
    ...program.getNgSemanticDiagnostics(),
  ].map(({ file }) => posix(relative(src, file?.fileName ?? 'config')));
  return [...new Set(files)].sort();
}

assert.deepEqual(diagnose([]), [], 'the example must compile unchanged');

const changes = [
  {
    change: 'Rename the path parameter',
    contract: [
      [contract, '/:id', '/:sku'],
      [contract, '{ id: z.string().check(', '{ sku: z.string().check('],
    ],
    express: [
      ['server.ts', '/api/express/products/:id', '/api/express/products/:sku'],
      [schema, 'id: z.string().check(', 'sku: z.string().check('],
    ],
    reports: {
      contract: ['app/contract-product.page.ts', 'server/get-product.api.ts'],
      // The URL of the page is positional, so it still works.
      express: ['comparison/express-product.route.ts'],
    },
  },
  {
    change: 'Rename a response field',
    contract: [[contract, 'price:', 'amount:']],
    express: [[schema, 'price:', 'amount:']],
    reports: {
      contract: ['app/product-view.ts'],
      express: ['comparison/express-product.page.ts'],
    },
  },
  {
    change: 'Change the type of a response field',
    contract: [
      [contract, 'z.number().check(z.nonnegative())', 'z.array(z.string())'],
    ],
    express: [
      [schema, 'z.number().check(z.nonnegative())', 'z.array(z.string())'],
    ],
    reports: {
      contract: ['app/product-view.ts'],
      express: ['comparison/express-product.page.ts'],
    },
  },
  {
    change: 'Move the URL',
    contract: [[contract, '/api/products/', '/api/catalog/']],
    express: [['server.ts', '/api/express/products/', '/api/express/catalog/']],
    // The contract needs nothing else. The Express page keeps calling the old
    // URL and nothing reports it.
    reports: { contract: [], express: [] },
  },
];

const impact = changes.map(({ change, reports, ...edits }) => {
  const row = { change };
  for (const version of ['contract', 'express']) {
    // Other operations reuse the contract, and the shared view takes its type
    // from it. Only the files of this read count.
    const own = [...versions[version].files, 'app/product-view.ts'];
    const found = diagnose(edits[version]).filter((file) => own.includes(file));
    assert.deepEqual(found, reports[version], `${change}: ${version}`);
    row[`${version} edits`] = new Set(edits[version].map(([f]) => f)).size;
    row[`${version} reported`] = found.length;
  }
  return row;
});

function listSources(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.ts'))
    .map((entry) => join(entry.parentPath, entry.name));
}
const sources = listSources(src).map((path) => readFileSync(path, 'utf8'));
const browser = resolve('dist/examples/angular-ssr/browser');
const chunks = new Map(
  readdirSync(browser)
    .filter((name) => name.endsWith('.js'))
    .map((name) => [name, readFileSync(join(browser, name))]),
);

/** A chunk and everything it imports statically. */
function closure(name, seen = new Set()) {
  if (seen.has(name)) return seen;
  seen.add(name);
  const imports = chunks
    .get(name)
    .toString()
    .matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g);
  for (const [, next] of imports) closure(next, seen);
  return seen;
}
const main = [...chunks.keys()].filter((name) => name.startsWith('main'));
assert.equal(main.length, 1, 'one main file');
const initial = closure(main[0]);

const cost = Object.entries(versions).map(([version, item]) => {
  const lines = item.files.flatMap((file) =>
    read(file)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split('\n')
      .filter((line) => line.trim() && !line.trim().startsWith('//')),
  );
  const own = [...chunks.keys()].filter((name) =>
    chunks.get(name).includes(item.selector),
  );
  assert.equal(own.length, 1, `one lazy chunk for ${version}`);
  // Opening the page also downloads the chunks it shares with other pages.
  const files = [...closure(own[0])]
    .filter((name) => !initial.has(name))
    .map((name) => chunks.get(name));
  const urls = sources.reduce(
    (total, source) => total + source.split(`${item.url}/`).length - 1,
    0,
  );
  return {
    version,
    'code lines': lines.length,
    'URL literals': urls,
    'page bytes': files.reduce((total, file) => total + file.length, 0),
    'page gzip': files.reduce(
      (total, file) => total + gzipSync(file, { level: 9 }).length,
      0,
    ),
  };
});
assert.equal(cost[0]['URL literals'], 1, 'the contract owns its URL');

console.table(impact);
console.table(cost);
