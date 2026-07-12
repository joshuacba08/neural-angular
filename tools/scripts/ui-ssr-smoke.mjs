import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import '@angular/compiler';

const bundle = findBundle('packages/ui/dist/fesm2022');
const ui = await import(pathToFileURL(bundle).href);

for (const exportName of [
  'NButton',
  'NCard',
  'NDialogService',
  'NDrawerService',
  'NMediaPreview',
  'NPromptInput',
  'NStreamingText',
  'NVoiceOrb',
]) {
  assert.ok(exportName in ui, `Expected ${exportName} to be exported from UI bundle.`);
}

console.log('Neural UI SSR import smoke passed.');

function findBundle(distPath) {
  const full = resolve(distPath);
  const bundles = readdirSync(full)
    .filter((entry) => entry.endsWith('.mjs'))
    .sort();

  if (bundles.length === 0) {
    throw new Error(`No UI bundle found in ${distPath}. Run the build target first.`);
  }

  return join(full, bundles[0]);
}
