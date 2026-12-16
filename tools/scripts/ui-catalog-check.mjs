// Checks every code example in the site's component catalog against the UI
// manifest, so the documentation cannot show an API that does not exist.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
// Node runs these files directly by removing their types.
import { validateTemplate } from '../../packages/mcp/src/validate-template.ts';
import { validateUsage } from '../../packages/mcp/src/validate-usage.ts';
import { buildUiManifest } from './lib/api-manifest-builder.mjs';

const root = process.cwd();
const manifest = buildUiManifest(root);
const exportedNames = new Set(
  [manifest.declarations, manifest.services, manifest.types, manifest.symbols]
    .flat()
    .map(({ name }) => name),
);
const bindableNames = new Set([
  ...manifest.declarations.flatMap(({ inputs, slots = [] }) => [
    ...inputs.map(({ name }) => name),
    ...slots.flatMap((slot) => slot.match(/\w+/g) ?? []),
  ]),
  'formControl',
  'formGroup',
  'ngModel',
]);
const catalogFiles = [
  'components-catalog.ts',
  'data-components-catalog.ts',
  'form-components-catalog.ts',
  'media-file-utilities-catalog.ts',
];
// codeBad is left out: it shows mistakes on purpose.
const SNIPPET_KEYS = new Set(['usageCode', 'snippet', 'code', 'codeGood']);

const failures = [];
let snippetCount = 0;
let entryCount = 0;

for (const file of catalogFiles) {
  const path = join(root, 'apps/site/src/data', file);
  const source = ts.createSourceFile(
    path,
    readFileSync(path, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  source.forEachChild(function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const slug = property(node, 'slug');
      const symbol = property(node, 'symbol');
      if (slug && symbol) checkEntry(file, source, node, slug, symbol);
    }
    node.forEachChild(visit);
  });
}

console.log('Neural UI catalog check');
console.log(`- Entries: ${entryCount}`);
console.log(`- Code examples: ${snippetCount}`);
if (failures.length > 0) {
  console.error(
    `- ${failures.length} problem(s):\n${failures.map((failure) => `    ${failure}`).join('\n')}`,
  );
  process.exit(1);
}
console.log('- Every example matches the public API.');

function checkEntry(file, source, entry, slug, symbol) {
  entryCount += 1;
  if (!exportedNames.has(symbol)) {
    failures.push(`${slug}: the package does not export ${symbol}.`);
  }
  entry.forEachChild(function visit(node) {
    if (
      ts.isPropertyAssignment(node) &&
      SNIPPET_KEYS.has(node.name.getText()) &&
      ts.isStringLiteralLike(node.initializer)
    ) {
      snippetCount += 1;
      const { line } = source.getLineAndCharacterOfPosition(node.getStart());
      for (const problem of validateUsage(node.initializer.text, [manifest])
        .problems) {
        failures.push(
          `${slug} (${file}:${line + 1}, ${node.name.getText()}): ${problem}`,
        );
      }
    } else if (ts.isStringLiteralLike(node) && !isCode(node)) {
      const { line } = source.getLineAndCharacterOfPosition(node.getStart());
      for (const problem of checkProse(node.text)) {
        failures.push(`${slug} (${file}:${line + 1}): ${problem}`);
      }
    }
    node.forEachChild(visit);
  });
}

function isCode(node) {
  const name = ts.isPropertyAssignment(node.parent)
    ? node.parent.name.getText()
    : '';
  return SNIPPET_KEYS.has(name) || name === 'codeBad';
}

/** Checks the tags and bindings that a sentence mentions. */
function checkProse(text) {
  const problems = [];
  for (const [tag] of text.matchAll(/<n-[\w-]+(?:\s[^<>]*)?>/g)) {
    const markup = tag.replaceAll('...', '').replaceAll('…', '').replace(/\/?>$/, '/>');
    problems.push(
      ...validateTemplate(markup, [manifest]).filter(
        (problem) =>
          // A sentence may name an input without its value.
          !/needs the required input|Empty expressions/.test(problem),
      ),
    );
  }
  for (const [, name] of text.matchAll(/\[\(?(\w+)\)?\]=/g)) {
    if (!bindableNames.has(name)) {
      problems.push(`no component has an input "${name}".`);
    }
  }
  return problems;
}

function property(object, name) {
  const found = object.properties.find(
    (candidate) => candidate.name?.getText() === name,
  );
  const value = found?.initializer;
  return value && ts.isStringLiteralLike(value) ? value.text : undefined;
}
