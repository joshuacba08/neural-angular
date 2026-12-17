import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import type { blocks } from '../data/blocks';

export const root = resolve(process.cwd(), '../../templates/blocks');

export function blockFiles(block: (typeof blocks)[number]) {
  if (block.path !== 'forms') {
    return [
      block.slug + '/index.ts',
      block.slug + '/' + block.manager,
      block.slug + '/' + block.slug + '.html',
      'shared/workspace.css',
    ];
  }
  return [
    'index.ts',
    block.slug + '.ts',
    block.manager,
    block.slug + '.html',
    'feature.ts',
  ]
    .map((name) => block.slug + '/' + name)
    .concat('shared/auth.css', 'shared/feature.css', 'shared/icons.ts');
}

export function readSource(name: string) {
  return readFileSync(resolve(root, name), 'utf8');
}
