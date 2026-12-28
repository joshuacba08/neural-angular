import { styleText } from 'node:util';
import { cancel, intro, isCancel, log, select } from '@clack/prompts';
import type { Tree } from '@angular-devkit/schematics';
import {
  hasWorkspace,
  inspectApp,
  listApps,
  PACKAGES,
  type AppInfo,
} from '../../schematics/src/index.ts';
import { gradient } from './color.ts';
import {
  angularVersion,
  listedPackages,
  packageManager,
  type PackageManager,
} from './packages.ts';
import { openTree } from './workspace.ts';

/** How to run the CLI, for the commands that it suggests. */
export const CLI = 'npx @neuralangular/cli';

export interface WorkspaceInfo {
  cwd: string;
  tree: Tree;
  angular: string;
  manager: PackageManager;
  nx: boolean;
  apps: AppInfo[];
}

export interface ChangeOptions {
  cwd: string;
  project?: string;
  dryRun: boolean;
  skipInstall: boolean;
  yes: boolean;
}

export interface Terminal {
  /** Whether a person can see and answer questions. */
  interactive: boolean;
  /** Whether to ask. It is false with --yes. */
  ask: boolean;
}

export interface Session extends WorkspaceInfo, ChangeOptions, Terminal {}

/** Stops the command when the person presses Escape or Ctrl+C. */
class Cancelled extends Error {}

export async function openWorkspace(cwd: string): Promise<WorkspaceInfo> {
  const tree = openTree(cwd);
  if (!hasWorkspace(tree)) {
    throw new Error(
      `There is no angular.json or nx.json in ${cwd}. Run the command in the folder of the workspace. To create an app, run ${CLI} new.`,
    );
  }
  const angular = angularVersion(cwd);
  const apps = await listApps(tree);
  const nx = tree.exists('/nx.json');
  if (apps.length === 0) {
    throw new Error(
      nx
        ? 'No project.json of the workspace has an Angular application with a build target.'
        : 'The workspace has no application.',
    );
  }
  return { cwd, tree, angular, manager: packageManager(cwd), nx, apps };
}

/** Opens the workspace for a command that changes it. */
export async function openSession(options: ChangeOptions): Promise<Session> {
  const terminal = checkTerminal(options);
  return { ...options, ...(await openWorkspace(options.cwd)), ...terminal };
}

/** Fails if the command has to ask and nobody can answer. */
export function checkTerminal({
  yes,
  dryRun,
}: Pick<ChangeOptions, 'yes' | 'dryRun'>): Terminal {
  const interactive = Boolean(process.stdin.isTTY && process.stdout.isTTY);
  if (!interactive && !yes && !dryRun) {
    throw new Error(
      'This terminal cannot show questions. Use --yes to apply the changes, or --dry-run to see them.',
    );
  }
  return { interactive, ask: interactive && !yes };
}

/** Runs a command that asks. Returns false if the person cancels. */
export async function cancellable(command: Promise<void>): Promise<boolean> {
  try {
    await command;
    return true;
  } catch (error) {
    if (!(error instanceof Cancelled)) throw error;
    cancel('Cancelled. Nothing changed.');
    return false;
  }
}

export function stop(): never {
  throw new Cancelled();
}

/** The answer to a question, unless the person cancels it. */
export function answer<T>(value: T | symbol): T {
  if (isCancel(value)) stop();
  return value as T;
}

export function welcome(title: string, interactive: boolean): void {
  if (interactive) console.log(`\n${banner()}\n`);
  intro(styleText('bold', title));
}

export async function chooseApp(session: Session): Promise<AppInfo> {
  const { apps, project, ask } = session;
  let app = project ? findApp(apps, project) : apps[0];
  if (!project && apps.length > 1) {
    if (!ask) {
      throw new Error(
        `Choose an app with --project. Use one of: ${names(apps)}.`,
      );
    }
    app = answer<AppInfo>(
      await select({
        message: 'App',
        options: apps.map((item) => ({ value: item, label: item.name })),
      }),
    );
  }
  log.info(describe(session, app));
  return app;
}

/** Why an app cannot use something that needs Angular UI, if it cannot. */
export async function needsUi(
  { cwd, tree }: WorkspaceInfo,
  project: string,
  who: string,
): Promise<string | undefined> {
  const { missingProviders } = (await inspectApp(tree, project)).ui;
  return !(PACKAGES.ui.name in listedPackages(cwd)) ||
    missingProviders.length > 0
    ? `${who} Angular UI. Run ${CLI} init first.`
    : undefined;
}

export function findApp(apps: readonly AppInfo[], name: string): AppInfo {
  const app = apps.find((item) => item.name === name);
  if (!app) {
    throw new Error(`There is no app "${name}". Use one of: ${names(apps)}.`);
  }
  return app;
}

function describe(
  { angular, manager, nx }: WorkspaceInfo,
  app: AppInfo,
): string {
  return [
    app.name,
    `Angular ${angular}`,
    manager,
    nx && 'Nx',
    app.ssr && 'SSR',
    app.tailwind && 'Tailwind CSS',
  ]
    .filter(Boolean)
    .join(styleText('dim', ' · '));
}

function names(apps: readonly AppInfo[]): string {
  return apps.map(({ name }) => name).join(', ');
}

function banner(): string {
  const name = ['█▄ █ █▀▀ █ █ █▀█ ▄▀█ █  ', '█ ▀█ ██▄ █▄█ █▀▄ █▀█ █▄▄'];
  return [
    ...name.map(
      (line) => `  ${gradient(line, ['#4285f4', '#7b5cf6', '#d946ef'])}`,
    ),
    styleText('dim', '  Angular'),
  ].join('\n');
}
