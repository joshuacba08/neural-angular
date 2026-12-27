import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { logging, normalize, virtualFs } from '@angular-devkit/core';
import { NodeJsSyncHost } from '@angular-devkit/core/node';
import {
  callRule,
  HostTree,
  type Rule,
  type SchematicContext,
  type Tree,
} from '@angular-devkit/schematics';
import { mountNx } from '../../schematics/src/index.ts';

export interface FileChange {
  kind: 'create' | 'update' | 'rename';
  path: string;
  /** New path of a renamed file. */
  to?: string;
  before: string;
  after: string;
}

/** The files of the workspace, to read them. */
export function openTree(cwd: string): Tree {
  const tree = filesOf(cwd);
  mountNx(tree);
  return tree;
}

/** Runs a rule on a tree, and returns its warnings. */
export async function runRule(rule: Rule, tree: Tree): Promise<string[]> {
  const warnings: string[] = [];
  const logger = new logging.Logger('neural');
  logger.subscribe(({ message }) => warnings.push(message));
  await new Promise((resolve, reject) =>
    callRule(rule, tree, { logger } as unknown as SchematicContext).subscribe({
      next: resolve,
      error: reject,
    }),
  );
  return warnings;
}

/** Runs a rule in memory, and returns what it would change. */
export async function previewRule(
  cwd: string,
  rule: Rule,
): Promise<{ changes: FileChange[]; warnings: string[] }> {
  // Changes stay in memory until `writeChanges()`.
  const tree = filesOf(cwd);
  const unmount = mountNx(tree);
  const warnings = await runRule(rule, tree);
  unmount();

  const changes = tree.actions.map((action): FileChange => {
    const path = action.path.slice(1);
    const read = () => readFileSync(join(cwd, path), 'utf8');
    switch (action.kind) {
      case 'c':
        return {
          kind: 'create',
          path,
          before: '',
          after: action.content.toString(),
        };
      case 'o':
        return {
          kind: 'update',
          path,
          before: read(),
          after: action.content.toString(),
        };
      case 'r':
        return {
          kind: 'rename',
          path,
          to: action.to.slice(1),
          before: read(),
          after: read(),
        };
      default:
        throw new Error(`Unexpected change in ${path}.`);
    }
  });
  return {
    changes: changes.filter(
      ({ kind, before, after }) => kind !== 'update' || before !== after,
    ),
    warnings,
  };
}

export function writeChanges(
  cwd: string,
  changes: readonly FileChange[],
): void {
  for (const { kind, path, to, after } of changes) {
    if (kind === 'rename') {
      renameSync(join(cwd, path), join(cwd, to!));
    } else {
      mkdirSync(dirname(join(cwd, path)), { recursive: true });
      writeFileSync(join(cwd, path), after);
    }
  }
}

function filesOf(cwd: string): Tree {
  return new HostTree(
    new virtualFs.ScopedHost(new NodeJsSyncHost(), normalize(cwd)),
  );
}
