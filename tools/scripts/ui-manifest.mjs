// Generates packages/ui/ai/manifest.json, the machine-readable public API of
// @neuralangular/angular-ui. The site's component pages read it, and it ships
// in the npm package so AI tools can read the API of the installed version.
//
//   node tools/scripts/ui-manifest.mjs          write the manifest
//   node tools/scripts/ui-manifest.mjs --check  fail if it is out of date, or
//                                               if a public member has no docs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { buildUiManifest, findUndocumented } from './lib/ui-manifest-builder.mjs';

const root = process.cwd();
const manifestPath = join(root, 'packages/ui/ai/manifest.json');
const manifest = buildUiManifest(root);
const json = `${JSON.stringify(manifest, null, 2)}\n`;

console.log('Neural UI manifest');
console.log(`- Components and directives: ${manifest.declarations.length}`);
console.log(`- Services: ${manifest.services.length}`);
console.log(`- Types: ${manifest.types.length}`);

if (process.argv.includes('--check')) {
  const errors = [];
  const undocumented = findUndocumented(manifest);
  if (undocumented.length > 0) {
    errors.push(
      `${undocumented.length} public member(s) have no JSDoc description:\n` +
        undocumented.map((name) => `    ${name}`).join('\n'),
    );
  }
  if (readManifest() !== json) {
    errors.push(
      'packages/ui/ai/manifest.json is out of date. Run `pnpm ui:manifest` and commit the result.',
    );
  }
  if (errors.length > 0) {
    console.error(errors.map((error) => `- ${error}`).join('\n'));
    process.exit(1);
  }
  console.log('- Up to date, and every public member is documented.');
} else {
  mkdirSync(dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, json);
  console.log('- Wrote packages/ui/ai/manifest.json');
}

function readManifest() {
  try {
    // Git may check the file out with CRLF on Windows.
    return readFileSync(manifestPath, 'utf8').replaceAll('\r\n', '\n');
  } catch {
    return '';
  }
}
