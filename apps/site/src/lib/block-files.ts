import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import type { blocks } from '../data/blocks';

export const root = resolve(process.cwd(), '../../templates/blocks');

/** The files of a block, and the shared files that its code uses. */
export function blockFiles(block: (typeof blocks)[number]) {
  const names =
    block.path === 'forms'
      ? [
          'index.ts',
          block.slug + '.ts',
          block.manager,
          block.slug + '.html',
          'feature.ts',
        ]
      : ['index.ts', block.manager, block.slug + '.html'];
  const own = names.map((name) => block.slug + '/' + name);
  const shared = own
    .filter((name) => name.endsWith('.ts'))
    .flatMap((name) => [
      ...readSource(name).matchAll(/'\.\.\/(shared\/[\w.-]+)'/g),
    ])
    .map(([, name]) => (name.endsWith('.css') ? name : name + '.ts'));
  return [...own, ...new Set(shared)];
}

export function readSource(name: string) {
  return readFileSync(resolve(root, name), 'utf8');
}
