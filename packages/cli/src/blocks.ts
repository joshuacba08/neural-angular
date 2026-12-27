import { readdirSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { blocks, families } from '../../../apps/site/src/data/blocks.ts';

const SITE = 'https://neuralangular.oroyajs.com/blocks';
/** The build copies templates/blocks here. */
const FOLDER = new URL('./blocks/', import.meta.url);

export interface Block {
  slug: string;
  title: string;
  description: string;
  family: string;
  /** Its page in the site, with the data and the services that it needs. */
  url: string;
  symbols: string;
  /** How to use it in a template. */
  markup: string;
}

/** The forms need a service of the app, so they also have a provider. */
const FORMS: Record<string, Pick<Block, 'symbols' | 'markup'>> = {
  'sign-in': {
    symbols: 'SignIn, ActivityPanel, provideSignIn',
    markup: `<n-sign-in (authenticated)="openWorkspace()">
  <n-activity-panel feature />
</n-sign-in>`,
  },
  'sign-up': {
    symbols: 'SignUp, StoriesPanel, provideSignUp',
    markup: `<n-sign-up termsUrl="/terms" (confirmationRequired)="showConfirmation($event)">
  <n-stories-panel feature />
</n-sign-up>`,
  },
};

/** The blocks of the site, in the order of its catalog. */
export const BLOCKS: readonly Block[] = families.flatMap(({ id, name }) =>
  blocks
    .filter(({ family }) => family === id)
    .map((block) => ({
      slug: block.slug,
      title: block.title,
      description: block.description,
      family: name,
      url: `${SITE}/${block.family}/${block.path}/${block.slug}`,
      ...('component' in block
        ? { symbols: block.component, markup: block.markup }
        : FORMS[block.slug]),
    })),
);

/** The files of the blocks, and then the shared files that they import. */
export function blockFiles(slugs: readonly string[]): Map<string, string> {
  const files = new Map<string, string>();
  const pending = slugs.flatMap((slug) =>
    readdirSync(new URL(`${slug}/`, FOLDER)).map((name) => `${slug}/${name}`),
  );
  // The loop also reads what it adds to the list.
  for (const path of pending) {
    if (files.has(path)) continue;
    const content = readFileSync(new URL(path, FOLDER), 'utf8');
    files.set(path, content.replaceAll('\r\n', '\n'));
    if (!path.endsWith('.ts')) continue;
    for (const [, local] of content.matchAll(/'(\.\.\/[\w./-]+)'/g)) {
      const target = posix.join(posix.dirname(path), local);
      pending.push(target.endsWith('.css') ? target : `${target}.ts`);
    }
  }
  return files;
}
