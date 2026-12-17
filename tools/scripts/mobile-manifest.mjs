// Generates packages/mobile/ai/manifest.json, the machine-readable public API of
// @neuralangular/angular-mobile. It ships in the npm package so AI tools can
// read the API of the installed version.
//
//   node tools/scripts/mobile-manifest.mjs          write the manifest
//   node tools/scripts/mobile-manifest.mjs --check  fail if it is out of date, or
//                                     if a public member has no docs
import { buildMobileManifest } from './lib/api-manifest-builder.mjs';
import { runManifestCommand } from './lib/manifest-command.mjs';

runManifestCommand({
  title: 'Neural Mobile manifest',
  folder: 'packages/mobile',
  command: 'pnpm mobile:manifest',
  build: buildMobileManifest,
});
