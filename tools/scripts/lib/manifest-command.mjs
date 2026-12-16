import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { findUndocumented } from './api-manifest-builder.mjs';

/**
 * Writes `<folder>/ai/manifest.json`. With --check, fails instead if the file is
 * out of date or if a public member has no description.
 */
export function runManifestCommand({ title, folder, command, build }) {
  const root = process.cwd();
  const file = `${folder}/ai/manifest.json`;
  const manifestPath = join(root, file);
  const manifest = build(root);
  const json = `${JSON.stringify(manifest, null, 2)}\n`;

  console.log(title);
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
    if (readManifest(manifestPath) !== json) {
      errors.push(
        `${file} is out of date. Run \`${command}\` and commit the result.`,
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
    console.log(`- Wrote ${file}`);
  }
}

function readManifest(manifestPath) {
  try {
    // Git may check the file out with CRLF on Windows.
    return readFileSync(manifestPath, 'utf8').replaceAll('\r\n', '\n');
  } catch {
    return '';
  }
}
