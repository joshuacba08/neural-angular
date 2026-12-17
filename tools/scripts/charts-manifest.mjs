// Generates packages/charts/ai/manifest.json, the machine-readable public API of
// @neuralangular/angular-charts. It ships in the npm package so AI tools can
// read the API of the installed version.
//
//   node tools/scripts/charts-manifest.mjs          write the manifest
//   node tools/scripts/charts-manifest.mjs --check  fail if it is out of date, or
//                                     if a public member has no docs
import { buildChartsManifest } from './lib/api-manifest-builder.mjs';
import { runManifestCommand } from './lib/manifest-command.mjs';

runManifestCommand({
  title: 'Neural Charts manifest',
  folder: 'packages/charts',
  command: 'pnpm charts:manifest',
  build: buildChartsManifest,
});
