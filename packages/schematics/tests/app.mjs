import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { callRule } from '@angular-devkit/schematics';
import { SchematicTestRunner } from '@angular-devkit/schematics/testing';

const collection = join(
  dirname(
    createRequire(import.meta.url).resolve('@schematics/angular/package.json'),
  ),
  'collection.json',
);
/** A new workspace, as `ng new` creates it. */
export async function newApp(options = {}) {
  const runner = new SchematicTestRunner('angular', collection);
  const workspace = await runner.runSchematic('workspace', {
    name: 'workspace',
    version: '22.0.0',
  });
  return runner.runSchematic(
    'application',
    { name: 'shop', projectRoot: '', skipInstall: true, ...options },
    workspace,
  );
}

/** Runs a rule, and returns its warnings. */
export async function apply(rule, tree) {
  const warnings = [];
  const logger = { warn: (message) => warnings.push(message) };
  await new Promise((resolve, reject) =>
    callRule(rule, tree, { logger }).subscribe({
      next: resolve,
      error: reject,
    }),
  );
  return warnings;
}

export const buildOptions = (tree) =>
  JSON.parse(tree.readText('/angular.json')).projects.shop.architect.build
    .options;
