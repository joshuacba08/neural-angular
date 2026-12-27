#!/usr/bin/env node
// "npm create neural-angular my-app" is "neural new my-app".
process.argv.splice(2, 0, 'new');
await import('@neuralangular/cli/dist/bin.js');
