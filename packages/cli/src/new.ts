import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { styleText } from 'node:util';
import { schema } from '@angular-devkit/core';
import {
  chain,
  formats,
  HostTree,
  SchematicEngine,
  type Rule,
  type Tree,
} from '@angular-devkit/schematics';
import {
  NodeModulesEngineHost,
  validateOptionsWithSchema,
} from '@angular-devkit/schematics/tools';
import {
  confirm,
  log,
  multiselect,
  outro,
  select,
  spinner,
  text,
} from '@clack/prompts';
import angular from '@schematics/angular/package.json' with { type: 'json' };
import { updateWorkspace } from '@schematics/angular/utility';
import { lastValueFrom, of } from 'rxjs';
import {
  addPackages,
  PACKAGES,
  setupTailwind,
  setupUi,
  type UiStyle,
} from '../../schematics/src/index.ts';
import { ADDABLE, IDS, parseId, type AddableId } from './add.ts';
import { example } from './examples.ts';
import {
  installCommand,
  MANAGERS,
  missingFrom,
  packageManager,
  run,
  type PackageManager,
} from './packages.ts';
import { answer, checkTerminal, CLI, welcome } from './session.ts';
import { startPage } from './start-page.ts';
import { chooseTheme } from './theme-creator.ts';
import { findTheme, type ThemeChoice } from './themes.ts';
import { runRule } from './workspace.ts';

export interface NewOptions {
  /** Folder where the folder of the app goes. */
  cwd: string;
  name?: string;
  style?: UiStyle;
  tailwind?: boolean;
  theme?: string;
  ssr?: boolean;
  /** Names of the packages to add to Angular UI. */
  packages?: readonly string[];
  manager?: string;
  skipGit: boolean;
  skipInstall: boolean;
  dryRun: boolean;
  yes: boolean;
}

interface AppChoices {
  name: string;
  style: UiStyle;
  tailwind: boolean;
  theme?: ThemeChoice;
  ssr: boolean;
  packages: AddableId[];
  manager: PackageManager;
}

/** Creates an Angular app that has Angular UI from the start. */
export async function newApp(options: NewOptions): Promise<void> {
  const { cwd, dryRun, skipInstall, skipGit } = options;
  // Wrong options fail before the first question.
  const theme = options.theme ? findTheme(options.theme) : undefined;
  const packages = options.packages?.map(parseId);
  const manager = parseManager(options.manager) ?? packageManager(cwd);
  checkFolder(cwd);
  if (options.name !== undefined) {
    const problem = nameProblem(cwd, options.name);
    if (problem) throw new Error(problem);
  }
  const { interactive, ask } = checkTerminal(options);
  if (options.name === undefined && !ask) {
    throw new Error('Choose a name for the app, such as my-app.');
  }

  welcome('Create an Angular app', interactive);
  const app: AppChoices = {
    name: options.name ?? (await chooseName(cwd)),
    style: options.style ?? (ask ? await chooseStyle() : 'scss'),
    tailwind: options.tailwind ?? (ask ? await chooseTailwind() : false),
    theme: theme ?? (ask ? await chooseTheme() : undefined),
    ssr: options.ssr ?? (ask ? await chooseSsr() : false),
    packages: packages ?? (ask ? await choosePackages() : []),
    manager,
  };

  const { tree, warnings } = await generate(app);
  for (const warning of warnings) log.warn(warning);
  const files = filesOf(tree);
  const folder = join(cwd, app.name);
  const install = installCommand(
    app.manager,
    packagesOf(tree, app.packages),
    // Angular gives pnpm a workspace file, and the folder does not exist yet.
    app.manager === 'pnpm' ? ['-w'] : [],
  );
  log.info([app.name, ...stackOf(app)].join(styleText('dim', ' · ')));
  if (dryRun) {
    log.step(
      [
        `Files to create in ${app.name}`,
        ...files.map(({ path }) => `${styleText('green', '+')} ${path}`),
      ].join('\n'),
    );
    log.step(`To install the packages\n${install}`);
    outro('Dry run. Nothing changed.');
    return;
  }

  for (const { path, content } of files) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), content);
  }
  log.success(`${files.length} files created in ${app.name}`);
  if (!skipGit) startRepository(folder);
  if (!skipInstall) await installAll(app, folder, install, interactive);

  for (const id of app.packages) log.message(example(id));
  const start =
    app.manager === 'npm' ? 'npm start' : `${app.manager} run start`;
  log.message(
    [
      'Start the app:',
      ...[`cd ${app.name}`, ...(skipInstall ? [install] : []), start].map(
        (line) => styleText('cyan', line),
      ),
      '',
      'Add ready-made screens:',
      styleText('cyan', `${CLI} block`),
    ].join('\n'),
  );
  outro(`${app.name} is ready.`);
}

/** Runs the schematics of Angular and the ones of Neural Angular in memory. */
async function generate(
  app: AppChoices,
): Promise<{ tree: Tree; warnings: string[] }> {
  const { name, style, tailwind, theme, ssr, packages, manager } = app;
  const host = new NodeModulesEngineHost([
    dirname(fileURLToPath(import.meta.url)),
  ]);
  const registry = new schema.CoreSchemaRegistry(formats.standardFormats);
  registry.addPostTransform(schema.transforms.addUndefinedDefaults);
  host.registerOptionsTransform(validateOptionsWithSchema(registry));
  const collection = new SchematicEngine(host).createCollection(
    '@schematics/angular',
  );
  const runSchematic = (schematic: string, options: object, tree: Tree) =>
    lastValueFrom(
      collection.createSchematic(schematic).call(options, of(tree)),
    );

  const workspace = await runSchematic(
    'workspace',
    // Angular releases the CLI and its schematics with the same version.
    { name, version: angular.version, packageManager: manager },
    new HostTree(),
  );
  const tree = await runSchematic(
    'application',
    { name, projectRoot: '', style, ssr, skipInstall: true },
    workspace,
  );
  const rules: Rule[] = [
    // First, because Angular UI then loads its styles in the sheet of Tailwind.
    ...(tailwind ? [setupTailwind(name)] : []),
    setupUi({ project: name, theme }),
    raiseBudget(name),
  ];
  if (packages.length > 0) rules.push(addPackages(name, packages));
  const warnings = await runRule(chain(rules), tree);
  const page = startPage({ name, style, stack: stackOf(app) });
  for (const [path, content] of Object.entries(page)) {
    if (tree.exists(path)) tree.overwrite(path, content);
    else tree.create(path, content);
  }
  return { tree, warnings };
}

/**
 * Angular warns from 500 kB, which an app with a few components and overlays
 * already reaches. The limit that stops the build stays the same.
 */
function raiseBudget(name: string): Rule {
  return updateWorkspace((workspace) => {
    const build = workspace.projects.get(name)?.targets.get('build');
    const production = build?.configurations?.['production'];
    const budgets = production?.['budgets'] as { type: string }[] | undefined;
    if (!production || !budgets) return;
    production['budgets'] = budgets.map((budget) =>
      budget.type === 'initial'
        ? { ...budget, maximumWarning: '750kB' }
        : budget,
    );
  });
}

/** What the person chose, for the summary and the first page. */
function stackOf(app: AppChoices): string[] {
  return [
    `Angular ${angular.version.split('.')[0]}`,
    app.style.toUpperCase(),
    ...(app.tailwind ? ['Tailwind CSS'] : []),
    app.theme?.label ?? 'Dark',
    ...(app.ssr ? ['SSR'] : []),
    ...['ui' as const, ...app.packages].map((id) => PACKAGES[id].label),
  ];
}

function packagesOf(tree: Tree, ids: readonly AddableId[]): string[] {
  const manifest = JSON.parse(tree.readText('/package.json'));
  return missingFrom(
    { ...manifest.dependencies, ...manifest.devDependencies },
    ['ui', ...ids],
    manifest.dependencies['@angular/core'],
  );
}

function filesOf(tree: Tree): { path: string; content: Buffer }[] {
  const files: { path: string; content: Buffer }[] = [];
  tree.visit((path) => {
    files.push({ path: path.slice(1), content: tree.read(path)! });
  });
  return files;
}

async function installAll(
  { name, manager }: AppChoices,
  folder: string,
  install: string,
  interactive: boolean,
): Promise<void> {
  const progress = interactive ? spinner() : undefined;
  progress?.start(`Installing with ${manager}`);
  try {
    await run(install, folder);
  } catch (error) {
    progress?.error('The packages were not installed');
    throw new Error(
      `${(error as Error).message}\n\nThe app is in ${name}, without its packages. Fix the problem and run this there:\n${install}`,
    );
  }
  if (progress) progress.stop('Packages installed');
  else log.success('Packages installed');
}

/** Without Git, or inside another repository, the app has none. */
function startRepository(folder: string): void {
  const git = (...args: string[]) =>
    spawnSync('git', args, { cwd: folder, stdio: 'ignore' }).status === 0;
  if (!git('rev-parse', '--is-inside-work-tree')) git('init');
}

function checkFolder(cwd: string): void {
  if (existsSync(join(cwd, 'nx.json'))) {
    throw new Error(
      `This folder is an Nx workspace. Create the app with "npx nx g @nx/angular:app", and then run ${CLI} init.`,
    );
  }
  if (existsSync(join(cwd, 'angular.json'))) {
    throw new Error(
      `This folder has an Angular workspace. To set up its app, run ${CLI} init.`,
    );
  }
}

function nameProblem(cwd: string, name: string): string | undefined {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
    return `Use lowercase letters, numbers and hyphens for the name, such as my-app, not "${name}".`;
  }
  const folder = join(cwd, name);
  return existsSync(folder) && readdirSync(folder).length > 0
    ? `The folder ${name} already has files. Choose another name.`
    : undefined;
}

function parseManager(name?: string): PackageManager | undefined {
  if (name === undefined) return undefined;
  const manager = MANAGERS.find((item) => item === name);
  if (!manager) {
    throw new Error(
      `--package-manager is one of ${MANAGERS.join(', ')}, not "${name}".`,
    );
  }
  return manager;
}

async function chooseName(cwd: string): Promise<string> {
  return answer<string>(
    await text({
      message: 'Name of the app',
      placeholder: 'my-app',
      defaultValue: 'my-app',
      validate: (value) => nameProblem(cwd, value || 'my-app'),
    }),
  );
}

async function chooseStyle(): Promise<UiStyle> {
  return answer<UiStyle>(
    await select<UiStyle>({
      message: 'Style language of the app',
      options: [
        { value: 'scss', label: 'SCSS' },
        { value: 'css', label: 'CSS' },
      ],
    }),
  );
}

async function chooseTailwind(): Promise<boolean> {
  return answer<boolean>(
    await confirm({
      message: 'Add Tailwind CSS?',
      initialValue: false,
    }),
  );
}

async function chooseSsr(): Promise<boolean> {
  return answer<boolean>(
    await confirm({
      message: 'Render the pages on the server (SSR)?',
      initialValue: false,
    }),
  );
}

async function choosePackages(): Promise<AddableId[]> {
  return answer<AddableId[]>(
    await multiselect<AddableId>({
      message: `What else do you want to add? ${styleText('dim', 'Space to select, Enter to continue')}`,
      required: false,
      options: IDS.map((id) => ({
        value: id,
        label: PACKAGES[id].label.replace('Angular ', ''),
        hint: ADDABLE[id],
      })),
    }),
  );
}
