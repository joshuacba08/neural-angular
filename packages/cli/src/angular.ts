import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schema } from '@angular-devkit/core';
import {
  formats,
  HostTree,
  SchematicEngine,
  type Tree,
} from '@angular-devkit/schematics';
import {
  NodeModulesEngineHost,
  validateOptionsWithSchema,
} from '@angular-devkit/schematics/tools';
import { lastValueFrom, of } from 'rxjs';

export type RunSchematic = (
  schematic: string,
  options: object,
  tree: Tree,
) => Promise<Tree>;

/** Prepares the schematics of Angular, to run them in memory. */
export function angularSchematics(): RunSchematic {
  const host = new NodeModulesEngineHost([
    dirname(fileURLToPath(import.meta.url)),
  ]);
  const registry = new schema.CoreSchemaRegistry(formats.standardFormats);
  registry.addPostTransform(schema.transforms.addUndefinedDefaults);
  host.registerOptionsTransform(validateOptionsWithSchema(registry));
  const collection = new SchematicEngine(host).createCollection(
    '@schematics/angular',
  );
  return (schematic, options, tree) =>
    lastValueFrom(
      collection.createSchematic(schematic).call(options, of(tree)),
    );
}

/** The rules that Angular writes for AI agents, for its current version. */
export async function angularRules(run: RunSchematic): Promise<string> {
  const tree = await run('ai-config', { tool: ['cursor'] }, new HostTree());
  return tree.readText('/AGENTS.md').trim();
}
