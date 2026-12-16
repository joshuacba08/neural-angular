// Generates packages/flow/ai/manifest.json, the machine-readable public API of
// @neuralangular/angular-flow. It ships in the npm package so AI tools can
// read the API of the installed version.
//
//   node tools/scripts/flow-manifest.mjs          write the manifest
//   node tools/scripts/flow-manifest.mjs --check  fail if it is out of date, or
//                                   if a public member has no docs
import { buildFlowManifest } from './lib/api-manifest-builder.mjs';
import { runManifestCommand } from './lib/manifest-command.mjs';

runManifestCommand({
  title: 'Neural Flow manifest',
  folder: 'packages/flow',
  command: 'pnpm flow:manifest',
  build: buildFlowManifest,
});
