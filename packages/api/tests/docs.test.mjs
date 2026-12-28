// The guides use names and options that exist, and their files are the ones
// that the consumer check compiles and runs.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const path = (name) =>
  fileURLToPath(new URL(`../../../${name}`, import.meta.url));
const read = (name) =>
  readFileSync(path(name), 'utf8').replaceAll('\r\n', '\n');
const migration = 'fixtures/external-angular-api-consumer/migration';

/** Code blocks with the line where each one starts. */
function blocks(file) {
  const text = read(file);
  return [...text.matchAll(/^```(ts|js|json)\n([\s\S]*?)^```$/gm)].map(
    ([, language, code], i, all) => ({
      language,
      code,
      name: `${file}:${text.slice(0, all[i].index).split('\n').length}`,
    }),
  );
}

const guide = blocks('docs/api/migrate-from-express.md');
// The external check compiles the `ts` blocks of the package guide together.
const readme = blocks('packages/api/README.md').filter(
  ({ language }) => language !== 'ts',
);

test('the guides show the files of the test application', () => {
  let compared = 0;
  for (const { code, name } of [...guide, ...readme]) {
    const file = /^\/\/ (src\/\S+\.ts)\n/.exec(code)?.[1];
    const source = ['read', 'write']
      .map((step) => `${migration}/${step}/${file}`)
      .find((candidate) => file && existsSync(path(candidate)));
    if (!source) continue;
    compared += 1;
    const shown = code.slice(code.indexOf('\n') + 1).trim();
    assert.ok(read(source).includes(shown), `${name} is not in ${source}`);
  }
  assert.equal(compared, 4);
});

test('the JSON examples are valid', () => {
  for (const { language, code, name } of [...guide, ...readme]) {
    if (language === 'json') assert.doesNotThrow(() => JSON.parse(code), name);
  }
});

/** What a fragment leaves out: names and files of the application. */
function isFragment({ code, messageText }) {
  const text = ts.flattenDiagnosticMessageText(messageText, '\n');
  return (
    [2304, 2552, 18004].includes(code) ||
    (code === 2307 && /module '\.\.?\//.test(text))
  );
}

/** Problems of each fragment, compiled as a file of this package. */
function compile(fragments) {
  const files = new Map(
    fragments.map(({ code, name }, i) => [
      path(`packages/api/tests/fragment-${i}.ts`).replaceAll('\\', '/'),
      { name, code: `export {};${code}` },
    ]),
  );
  const options = {
    strict: true,
    noImplicitAny: false,
    noEmit: true,
    skipLibCheck: true,
    experimentalDecorators: true,
    module: ts.ModuleKind.Preserve,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    types: [],
  };
  const host = ts.createCompilerHost(options);
  const { getSourceFile, fileExists } = host;
  host.fileExists = (name) => files.has(name) || fileExists(name);
  host.getSourceFile = (name, ...rest) =>
    files.has(name)
      ? ts.createSourceFile(name, files.get(name).code, rest[0], true)
      : getSourceFile(name, ...rest);
  const program = ts.createProgram([...files.keys()], options, host);
  return ts
    .getPreEmitDiagnostics(program)
    .filter((diagnostic) => !isFragment(diagnostic))
    .map(
      ({ file, messageText }) =>
        `${files.get(file?.fileName)?.name}: ${ts.flattenDiagnosticMessageText(messageText, '\n')}`,
    );
}

test('the fragments use exports and options that exist', () => {
  const code = [...guide, ...readme].filter(
    ({ language }) => language !== 'json',
  );
  // A property alone is shown without its class or object.
  const wrapped = code.map((block) => ({
    ...block,
    code: block.code
      .replace(/^readonly [\s\S]*/, (line) => `class Page {\n${line}}`)
      .replace(/^(authenticate: .*),$/m, '({ $1 });'),
  }));
  assert.ok(wrapped.length >= 12);
  assert.deepEqual(compile(wrapped), []);

  // The check itself finds a wrong name and a wrong option.
  const from = "from '@neuralangular/angular-api";
  const wrong = compile([
    { name: 'a', code: `import { mountApis } ${from}/server';` },
    {
      name: 'b',
      code: `import { createLocalApi } ${from}/server';\ncreateLocalApi([], { skip: [] });`,
    },
    { name: 'c', code: `import { x } ${from}/none';` },
  ]);
  assert.equal(wrong.length, 3, wrong.join('\n'));
});
