import { posix } from 'node:path';
import { styleText } from 'node:util';
import { autocompleteMultiselect } from '@clack/prompts';
import { addBlocks } from '../../schematics/src/index.ts';
import { applyPlan } from './apply.ts';
import { blockFiles, BLOCKS, type Block } from './blocks.ts';
import { missingPackages } from './packages.ts';
import {
  answer,
  chooseApp,
  CLI,
  needsUi,
  openSession,
  welcome,
  type ChangeOptions,
} from './session.ts';

/** With more blocks, the example of each one would hide the result. */
const MAX_EXAMPLES = 3;

export interface BlockOptions extends ChangeOptions {
  blocks: readonly string[];
  /** Folder for the blocks, from the root of the workspace. */
  path?: string;
  overwrite: boolean;
}

export async function block(options: BlockOptions): Promise<void> {
  // Wrong names fail before the first question.
  const named = [...new Set(options.blocks)].map(findBlock);
  const path = options.path ? parsePath(options.path) : undefined;
  const session = await openSession(options);
  if (named.length === 0 && !session.ask) {
    throw new Error(
      `Choose the blocks to add. ${CLI} block --list shows all of them.`,
    );
  }
  welcome('Add blocks', session.interactive);
  const app = await chooseApp(session);
  const problem = await needsUi(session, app.name, 'The blocks need');
  if (problem) throw new Error(problem);

  const blocks = named.length > 0 ? named : await chooseBlocks();
  const folder = path ?? `${app.sourceRoot}/app/blocks`;
  const from = posix.relative(`${app.sourceRoot}/app`, folder);
  const module = from.startsWith('.') ? from : `./${from}`;
  await applyPlan(session, {
    rule: addBlocks({
      folder,
      files: blockFiles(blocks.map(({ slug }) => slug)),
      overwrite: options.overwrite,
    }),
    // The blocks use the peer dependencies of Angular UI, such as the forms.
    packages: missingPackages(session.cwd, ['ui'], session.angular),
    subject:
      blocks.length === 1
        ? `${blocks[0].title} is`
        : `${blocks.length} blocks are`,
    next: usage(blocks, module),
  });
}

export function listBlocks(): void {
  const width = Math.max(...BLOCKS.map(({ slug }) => slug.length));
  let family = '';
  for (const block of BLOCKS) {
    if (block.family !== family) {
      console.log(`${family && '\n'}${styleText('bold', block.family)}`);
      family = block.family;
    }
    console.log(
      `  ${block.slug.padEnd(width)}  ${styleText('dim', block.description)}`,
    );
  }
}

function findBlock(name: string): Block {
  const found = BLOCKS.find(({ slug }) => slug === name);
  if (!found) {
    throw new Error(
      `Unknown block "${name}". ${CLI} block --list shows all of them.`,
    );
  }
  return found;
}

function parsePath(path: string): string {
  const folder = posix.normalize(path.replaceAll('\\', '/')).replace(/\/$/, '');
  if (/^(\/|\.\.(\/|$)|[a-z]:)/i.test(folder) || folder === '.') {
    throw new Error(
      `--path is a folder inside the workspace, such as src/app/blocks, not "${path}".`,
    );
  }
  return folder;
}

async function chooseBlocks(): Promise<Block[]> {
  return answer<Block[]>(
    await autocompleteMultiselect<Block>({
      message: 'What blocks do you want to add?',
      placeholder: 'Type to search',
      maxItems: 10,
      required: true,
      options: BLOCKS.map((block) => ({
        value: block,
        label: block.title,
        hint: `${block.family}: ${block.description}`,
      })),
    }),
  );
}

function usage(blocks: readonly Block[], module: string): string[] {
  const code = (text: string) =>
    text
      .split('\n')
      .map((line) => styleText('cyan', line))
      .join('\n');
  const load = ({ symbols, slug }: Block) =>
    code(`import { ${symbols} } from '${module}/${slug}';`);
  if (blocks.length > MAX_EXAMPLES) {
    return [
      [
        'The page of each block has an example, with the data that it needs:',
        ...blocks.map(({ url }) => url),
      ].join('\n'),
    ];
  }
  return blocks.map((block) =>
    [
      styleText('bold', block.title),
      load(block),
      code(block.markup),
      `Its data and services: ${block.url}`,
    ].join('\n'),
  );
}
