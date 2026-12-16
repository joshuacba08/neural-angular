// Generates packages/ui/ai/manifest.json, the machine-readable public API of
// @neuralangular/angular-ui. The site's component pages read it, and it ships
// in the npm package so AI tools can read the API of the installed version.
//
//   node tools/scripts/ui-manifest.mjs          write the manifest
//   node tools/scripts/ui-manifest.mjs --check  fail if it is out of date, or
//                                 if a public member has no docs
import { buildUiManifest } from './lib/api-manifest-builder.mjs';
import { runManifestCommand } from './lib/manifest-command.mjs';

runManifestCommand({
  title: 'Neural UI manifest',
  folder: 'packages/ui',
  command: 'pnpm ui:manifest',
  build: buildUiManifest,
});
