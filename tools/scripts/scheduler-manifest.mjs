// Generates packages/scheduler/ai/manifest.json, the machine-readable public API of
// @neuralangular/angular-scheduler. It ships in the npm package so AI tools can
// read the API of the installed version.
//
//   node tools/scripts/scheduler-manifest.mjs          write the manifest
//   node tools/scripts/scheduler-manifest.mjs --check  fail if it is out of date, or
//                                   if a public member has no docs
import { buildSchedulerManifest } from './lib/api-manifest-builder.mjs';
import { runManifestCommand } from './lib/manifest-command.mjs';

runManifestCommand({
  title: 'Neural Scheduler manifest',
  folder: 'packages/scheduler',
  command: 'pnpm scheduler:manifest',
  build: buildSchedulerManifest,
});
