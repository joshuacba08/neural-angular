#!/usr/bin/env node
import { statSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs, type ParseArgsOptionsConfig } from 'node:util';
import cli from '../package.json' with { type: 'json' };
import type { UiStyle } from '../../schematics/src/index.ts';
import { add, ADDABLE } from './add.ts';
import { AGENT_IDS } from './agents.ts';
import { block, listBlocks } from './block.ts';
import { doctor } from './doctor.ts';
import { init } from './init.ts';
import { newApp } from './new.ts';
import { MANAGERS } from './packages.ts';
import { cancellable } from './session.ts';
import { DEPLOY_TARGETS } from './ssr.ts';
import { theme } from './theme.ts';
import { THEMES } from './themes.ts';

const COMMON_HELP = `  --project <name>   App to use, if the workspace has several
  --cwd <folder>     Folder of the Angular workspace (default: current folder)
  -h, --help         Show this help`;

const WRITE_HELP = `  --dry-run          Show the changes without writing or installing
  -y, --yes          Do not ask; use the options and the default values`;

const CHANGE_HELP = `${WRITE_HELP}
  --skip-install     Change the files, but do not install packages`;

const names = (from: number, to?: number) =>
  THEMES.slice(from, to)
    .map(({ name }) => name)
    .join(', ');

const HELP: Record<string, string> = {
  '': `Usage: neural <command> [options]

  new [name]         Create an Angular app with Angular UI
  init               Set up Angular UI: packages, styles, theme and providers
  add [packages]     Add ${Object.keys(ADDABLE).join(', ')}
  block [names]      Copy ready-made screens and sections to an app
  theme [name]       Choose the theme of an app, or create one
  doctor             Find what is missing in the setup, and how to fix it

  -h, --help         Show this help, or the help of a command
  -v, --version      Show the version`,
  new: `Usage: neural new [name] [options]

Creates an Angular app with Angular UI, its theme and the packages that you
choose. It asks for what you do not write.

  --style <css|scss> Style language of the app (default: scss)
  --tailwind         Add Tailwind CSS, with the colors of the theme
  --theme <name>     ${names(0, 3)} (default: dark), or a preset:
                     ${names(3, 6)},
                     ${names(6)}
  --ssr              Render the pages on the server, with an API
  --deploy <${Object.keys(DEPLOY_TARGETS).join('|')}>
                     Where the app with SSR goes (default: node)
  --add <packages>   Also add ${Object.keys(ADDABLE).join(', ')}, with commas between them
  --agents <names>   Rules and MCP server for ${AGENT_IDS.join(', ')},
                     with commas between them
  --package-manager <name>
                     ${MANAGERS.join(', ')} (default: the one that runs this)
  --skip-git         Do not create a Git repository
  --skip-install     Create the files, but do not install packages
  --dry-run          Show the files without writing or installing
  -y, --yes          Do not ask; use the options and the default values
  --cwd <folder>     Folder where the app goes (default: current folder)
  -h, --help         Show this help`,
  init: `Usage: neural init [options]

Sets up @neuralangular/angular-ui in an Angular app: packages, styles, theme
and providers. It shows the changes and asks before it writes anything.

  --style <css|scss> Style language of the app (default: the one it has)
  --theme <name>     ${names(0, 3)} (default: dark), or a preset:
                     ${names(3, 6)},
                     ${names(6)}
  --agents <names>   Rules and MCP server for ${AGENT_IDS.join(', ')},
                     with commas between them
${CHANGE_HELP}
${COMMON_HELP}`,
  add: `Usage: neural add [packages] [options]

Adds packages to an Angular app, with the styles, providers and packages that
they need. Without names, it asks. It shows the changes before it writes.

${Object.entries(ADDABLE)
  .map(
    ([id, use]) => `  ${id.padEnd(18)} ${use[0].toUpperCase()}${use.slice(1)}`,
  )
  .join('\n')}

${CHANGE_HELP}
${COMMON_HELP}`,
  block: `Usage: neural block [names] [options]

Copies blocks to an Angular app: screens and sections with their logic, made
with Angular UI. The code is yours, so you can change it. Without names, it
asks. It keeps the files that you have changed.

  --list             Show all the blocks
  --path <folder>    Folder for the blocks (default: src/app/blocks)
  --overwrite        Replace the files that you have changed
${CHANGE_HELP}
${COMMON_HELP}`,
  theme: `Usage: neural theme [name] [options]

Changes the theme of an app with Angular UI. Without a name or colors, it asks,
and you can create a theme step by step.

Names: ${names(0, 3)},
  ${names(3, 6)},
  ${names(6)}

To create a theme, use at least one of these. With a name, the new theme starts
from that one. Write the colors without the #, or in quotes.

  --primary <hex>    Main color, such as 7c3aed
  --secondary <hex>  Second color
  --background <hex> Color of the page
  --scheme <scheme>  dark (default) or light
  --radius <pixels>  Corners, from 0 to 24 (default: 12)
  --name <name>      Name of the new theme (default: Custom)

${WRITE_HELP}
${COMMON_HELP}`,
  doctor: `Usage: neural doctor [options]

Checks the versions, styles and providers of the Neural Angular packages. It
changes nothing, and exits with code 1 if it finds problems.

${COMMON_HELP}`,
};

const COMMON = {
  project: { type: 'string' },
  cwd: { type: 'string', default: '.' },
  help: { type: 'boolean', short: 'h', default: false },
} satisfies ParseArgsOptionsConfig;

const WRITE = {
  ...COMMON,
  'dry-run': { type: 'boolean', default: false },
  yes: { type: 'boolean', short: 'y', default: false },
} satisfies ParseArgsOptionsConfig;

const CHANGE = {
  ...WRITE,
  'skip-install': { type: 'boolean', default: false },
} satisfies ParseArgsOptionsConfig;

try {
  if (!(await main(process.argv.slice(2)))) process.exitCode = 1;
} catch (error) {
  console.error(`neural: ${(error as Error).message}`);
  process.exitCode = 1;
}

async function main([command = '', ...args]: string[]): Promise<boolean> {
  switch (command) {
    case 'new': {
      const { values, positionals } = parseArgs({
        args,
        options: {
          ...CHANGE,
          style: { type: 'string' },
          theme: { type: 'string' },
          tailwind: { type: 'boolean' },
          ssr: { type: 'boolean' },
          deploy: { type: 'string' },
          add: { type: 'string', multiple: true },
          agents: { type: 'string', multiple: true },
          'package-manager': { type: 'string' },
          'skip-git': { type: 'boolean', default: false },
        },
        allowPositionals: true,
        allowNegative: true,
      });
      if (values.help) return help(command);
      if (positionals.length > 1) throw new Error('Choose only one name.');
      return cancellable(
        newApp({
          ...changeOptions(values),
          name: positionals[0],
          style: parseStyle(values.style),
          tailwind: values.tailwind,
          theme: values.theme,
          ssr: values.ssr,
          deploy: values.deploy,
          packages: values.add?.flatMap((ids) => ids.split(',')),
          agents: values.agents?.flatMap((ids) => ids.split(',')),
          manager: values['package-manager'],
          skipGit: values['skip-git'],
        }),
      );
    }
    case 'init': {
      const { values } = parseArgs({
        args,
        options: {
          ...CHANGE,
          style: { type: 'string' },
          theme: { type: 'string' },
          agents: { type: 'string', multiple: true },
        },
      });
      if (values.help) return help(command);
      const { theme } = values;
      const style = parseStyle(values.style);
      const agents = values.agents?.flatMap((ids) => ids.split(','));
      return cancellable(
        init({ ...changeOptions(values), style, theme, agents }),
      );
    }
    case 'add': {
      const { values, positionals } = parseArgs({
        args,
        options: CHANGE,
        allowPositionals: true,
      });
      if (values.help) return help(command);
      return cancellable(
        add({ ...changeOptions(values), packages: positionals }),
      );
    }
    case 'block': {
      const { values, positionals } = parseArgs({
        args,
        options: {
          ...CHANGE,
          list: { type: 'boolean', default: false },
          path: { type: 'string' },
          overwrite: { type: 'boolean', default: false },
        },
        allowPositionals: true,
      });
      if (values.help) return help(command);
      if (values.list) {
        listBlocks();
        return true;
      }
      const { path, overwrite } = values;
      return cancellable(
        block({
          ...changeOptions(values),
          blocks: positionals,
          path,
          overwrite,
        }),
      );
    }
    case 'theme': {
      const { values, positionals } = parseArgs({
        args,
        options: {
          ...WRITE,
          primary: { type: 'string' },
          secondary: { type: 'string' },
          background: { type: 'string' },
          scheme: { type: 'string' },
          radius: { type: 'string' },
          name: { type: 'string' },
        },
        allowPositionals: true,
      });
      if (values.help) return help(command);
      if (positionals.length > 1) throw new Error('Choose only one theme.');
      const { primary, secondary, background, scheme, radius, name } = values;
      if (scheme !== undefined && scheme !== 'dark' && scheme !== 'light') {
        throw new Error(`--scheme is dark or light, not "${scheme}".`);
      }
      if (radius !== undefined && !/^(\d|1\d|2[0-4])$/.test(radius)) {
        throw new Error(`--radius goes from 0 to 24, not "${radius}".`);
      }
      return cancellable(
        theme({
          ...changeOptions(values),
          theme: positionals[0],
          name,
          design: {
            colorScheme: scheme,
            primary,
            secondary,
            base: background,
            radiusMd: radius === undefined ? undefined : Number(radius),
          },
        }),
      );
    }
    case 'doctor': {
      const { values } = parseArgs({ args, options: COMMON });
      if (values.help) return help(command);
      return doctor({ cwd: folder(values.cwd), project: values.project });
    }
    case '':
    case '-h':
    case '--help':
    case 'help':
      return help(args[0]);
    case '-v':
    case '--version':
      console.log(cli.version);
      return true;
    default:
      throw new Error(`Unknown command "${command}". Run "neural --help".`);
  }
}

function changeOptions(values: {
  cwd: string;
  project?: string;
  'dry-run': boolean;
  'skip-install'?: boolean;
  yes: boolean;
}) {
  return {
    cwd: folder(values.cwd),
    project: values.project,
    dryRun: values['dry-run'],
    skipInstall: values['skip-install'] ?? false,
    yes: values.yes,
  };
}

function parseStyle(style?: string): UiStyle | undefined {
  if (style !== undefined && style !== 'css' && style !== 'scss') {
    throw new Error(`--style is css or scss, not "${style}".`);
  }
  return style;
}

function folder(path: string): string {
  const cwd = resolve(path);
  if (!statSync(cwd, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`The folder ${cwd} does not exist.`);
  }
  return cwd;
}

function help(command = ''): boolean {
  console.log(HELP[command] ?? HELP['']);
  return true;
}
