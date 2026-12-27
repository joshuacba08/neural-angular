import { SchematicsException, type Tree } from '@angular-devkit/schematics';
import {
  readWorkspace,
  type ProjectDefinition,
  type WorkspaceDefinition,
} from '@schematics/angular/utility';

const COMPONENT = '@schematics/angular:component';
const STYLESHEET = /\.(css|scss|sass|less)$/;

export interface AppInfo {
  name: string;
  /** Style language of new components: css, scss, sass or less. */
  style: string;
  ssr: boolean;
  tailwind: boolean;
  /** Folder of its code, such as src. */
  sourceRoot: string;
  /** Folder of the built files that the browser loads. */
  browserOutput: string;
}

export function hasWorkspace(tree: Tree): boolean {
  return tree.exists('/angular.json') || tree.exists('/.angular.json');
}

/** The applications of the workspace that have a build with styles. */
export async function listApps(tree: Tree): Promise<AppInfo[]> {
  const workspace = await readWorkspace(tree);
  return [...workspace.projects]
    .filter(
      ([, project]) =>
        project.extensions['projectType'] === 'application' &&
        project.targets.has('build'),
    )
    .map(([name, project]) => ({
      name,
      style: componentStyle(project),
      ssr: Boolean(buildOptions(project)['server']),
      tailwind: Boolean(tailwindSheet(tree, project)),
      sourceRoot: sourceRoot(project),
      browserOutput: browserOutput(name, project),
    }));
}

export function getApp(
  workspace: WorkspaceDefinition,
  name: string,
): ProjectDefinition {
  const app = workspace.projects.get(name);
  if (!app) throw new SchematicsException(`There is no project "${name}".`);
  return app;
}

export function buildOptions(
  project: ProjectDefinition,
): Record<string, unknown> {
  const build = project.targets.get('build');
  if (!build) throw new Error('The project has no build target.');
  return (build.options ??= {});
}

export function sourceRoot(project: ProjectDefinition): string {
  return project.sourceRoot ?? [project.root, 'src'].filter(Boolean).join('/');
}

function browserOutput(name: string, project: ProjectDefinition): string {
  const path = buildOptions(project)['outputPath'] as
    | string
    | { base: string; browser?: string }
    | undefined;
  return typeof path === 'object'
    ? [path.base, path.browser ?? 'browser'].filter(Boolean).join('/')
    : `${path ?? `dist/${name}`}/browser`;
}

/** Paths of the global stylesheets, in the order of angular.json. */
export function stylesheets(project: ProjectDefinition): string[] {
  const styles = (buildOptions(project)['styles'] ?? []) as (
    | string
    | { input: string }
  )[];
  return styles
    .map((entry) => (typeof entry === 'string' ? entry : entry.input))
    .filter((path) => STYLESHEET.test(path));
}

/** The first global stylesheet that belongs to the app, not to a package. */
export function appStylesheet(project: ProjectDefinition): string | undefined {
  return stylesheets(project).find(
    (path) => !path.includes('node_modules') && !path.endsWith('/neural.css'),
  );
}

export function componentStyle(project: ProjectDefinition): string {
  const schematics = project.extensions['schematics'] as
    | Record<string, { style?: string }>
    | undefined;
  return (
    schematics?.[COMPONENT]?.style ??
    appStylesheet(project)?.split('.').pop() ??
    'css'
  );
}

export function setComponentStyle(
  project: ProjectDefinition,
  style: string,
): void {
  const schematics = (project.extensions['schematics'] ?? {}) as Record<
    string,
    Record<string, string>
  >;
  project.extensions['schematics'] = {
    ...schematics,
    [COMPONENT]: { ...schematics[COMPONENT], style },
  };
}

/** The .css file that loads Tailwind CSS v4. */
export function tailwindSheet(
  tree: Tree,
  project: ProjectDefinition,
): string | undefined {
  return stylesheets(project).find((path) =>
    TAILWIND_IMPORT.test(readText(tree, path)),
  );
}

export const TAILWIND_IMPORT = /@import\s+(?:url\()?['"]tailwindcss['"][^;]*;/;

export function readText(tree: Tree, path: string): string {
  return tree.exists(path) ? tree.readText(path) : '';
}
