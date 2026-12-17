// Generates packages/editor/ai/manifest.json, the machine-readable public API of
// @neuralangular/angular-editor. It ships in the npm package so AI tools can
// read the API of the installed version.
//
//   node tools/scripts/editor-manifest.mjs          write the manifest
//   node tools/scripts/editor-manifest.mjs --check  fail if it is out of date, or
//                                     if a public member has no docs
import { buildEditorManifest } from './lib/api-manifest-builder.mjs';
import { runManifestCommand } from './lib/manifest-command.mjs';

runManifestCommand({
  title: 'Neural Editor manifest',
  folder: 'packages/editor',
  command: 'pnpm editor:manifest',
  build: buildEditorManifest,
});
