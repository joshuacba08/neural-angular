import type { Rule } from '@angular-devkit/schematics';

export interface AddBlocksOptions {
  /** Folder for the blocks, from the root of the workspace. */
  folder: string;
  /** Content of each file, by its path in that folder. */
  files: ReadonlyMap<string, string>;
  /** Replace the files that the app has changed. */
  overwrite?: boolean;
}

/** Copies blocks to an app. Their code belongs to the app from then on. */
export function addBlocks({
  folder,
  files,
  overwrite = false,
}: AddBlocksOptions): Rule {
  return (tree, context) => {
    const kept: string[] = [];
    for (const [name, content] of files) {
      const path = `${folder}/${name}`;
      if (!tree.exists(path)) {
        tree.create(path, content);
      } else if (lines(tree.readText(path)) === lines(content)) {
        continue;
      } else if (overwrite) {
        tree.overwrite(path, content);
      } else {
        kept.push(path);
      }
    }
    if (kept.length > 0) {
      context.logger.warn(
        [
          'These files have changes, so they stay as they are. Use --overwrite to replace them:',
          ...kept,
        ].join('\n'),
      );
    }
  };
}

/** Git can change the line endings of a file that nobody edited. */
function lines(text: string): string {
  return text.replaceAll('\r\n', '\n');
}
