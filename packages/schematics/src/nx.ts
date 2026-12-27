import type { Tree } from '@angular-devkit/schematics';
import { JSONFile } from '@schematics/angular/utility/json-file';

const WORKSPACE = '/angular.json';
const ANGULAR_COMPONENT = '@schematics/angular:component';
const NX_COMPONENT = '@nx/angular:component';
const SKIPPED_FOLDER = /^(\..*|node_modules|dist|tmp)$/;

/** Executors that take the options of an Angular builder. */
const BUILDERS: Record<string, string> = {
  '@nx/angular:application': '@angular/build:application',
  '@nx/angular:browser-esbuild':
    '@angular-devkit/build-angular:browser-esbuild',
  '@nx/angular:webpack-browser': '@angular-devkit/build-angular:browser',
};

type Generators = Record<
  string,
  { style?: string; component?: { style?: string } }
>;

interface Target {
  executor?: string;
  options?: Record<string, unknown>;
}

interface NxProject {
  name?: string;
  projectType?: string;
  sourceRoot?: string;
  generators?: Generators;
  targets?: Record<string, Target>;
}

interface AngularProject {
  projectType: string;
  root: string;
  sourceRoot: string;
  schematics: Record<string, { style?: string }>;
  architect: Record<
    string,
    { builder: string; options: Record<string, unknown> }
  >;
}

/**
 * The utilities of Angular only read angular.json, which an Nx workspace does
 * not have. This adds one to the tree, with the Angular apps of the workspace.
 * The function that it returns removes it, and saves its changes in the
 * project.json of each app.
 */
export function mountNx(tree: Tree): () => void {
  if (
    !tree.exists('/nx.json') ||
    tree.exists(WORKSPACE) ||
    tree.exists('/.angular.json')
  ) {
    return () => undefined;
  }

  const defaults = readJson<{ generators?: Generators }>(tree, '/nx.json');
  /** What each path of the options was before replacing its tokens. */
  const tokens = new Map<string, string>();
  const paths = new Map<string, string>();
  const projects: Record<string, AngularProject> = {};
  for (const path of projectFiles(tree)) {
    const project = readJson<NxProject>(tree, path);
    if (!/angular/.test(project.targets?.['build']?.executor ?? '')) continue;
    const root = path.slice(1).replace(/\/?project\.json$/, '');
    const name = project.name ?? packageName(tree, root) ?? baseName(root);
    const style =
      componentStyle(project.generators) ?? componentStyle(defaults.generators);
    paths.set(name, path);
    projects[name] = {
      projectType: project.projectType ?? 'application',
      root,
      sourceRoot: (project.sourceRoot ?? join(root, 'src')).replace(
        /^\.\//,
        '',
      ),
      schematics: style ? { [ANGULAR_COMPONENT]: { style } } : {},
      architect: Object.fromEntries(
        Object.entries(project.targets ?? {}).map(
          ([target, { executor = '', options = {} }]) => [
            target,
            {
              builder: BUILDERS[executor] ?? executor,
              options: mapStrings(options, (text) => {
                const value = replaceTokens(text, root);
                if (value !== text) tokens.set(value, text);
                return value;
              }),
            },
          ],
        ),
      ),
    };
  }
  tree.create(WORKSPACE, JSON.stringify({ version: 1, projects }, null, 2));

  return () => {
    const changed = readJson<{ projects: typeof projects }>(tree, WORKSPACE);
    tree.delete(WORKSPACE);
    for (const [name, path] of paths) {
      const before = projects[name];
      const after = changed.projects[name];
      const file = new JSONFile(tree, path);
      for (const [target, { options }] of Object.entries(after.architect)) {
        for (const [key, value] of Object.entries(options)) {
          const old = before.architect[target].options[key];
          if (JSON.stringify(value) === JSON.stringify(old)) continue;
          file.modify(
            ['targets', target, 'options', key],
            mapStrings(value, (text) => tokens.get(text) ?? text) as string,
            false,
          );
        }
      }
      const style = after.schematics?.[ANGULAR_COMPONENT]?.style;
      if (style && style !== before.schematics[ANGULAR_COMPONENT]?.style) {
        file.modify(['generators', NX_COMPONENT, 'style'], style, false);
      }
    }
  };
}

function projectFiles(tree: Tree): string[] {
  const files: string[] = [];
  const visit = (folder: ReturnType<Tree['getDir']>) => {
    if (folder.subfiles.some((name) => name === 'project.json')) {
      files.push(`/${join(folder.path.slice(1), 'project.json')}`);
    }
    for (const name of folder.subdirs) {
      if (!SKIPPED_FOLDER.test(name)) visit(folder.dir(name));
    }
  };
  visit(tree.root);
  return files;
}

function componentStyle(generators: Generators = {}): string | undefined {
  return (
    generators[NX_COMPONENT]?.style ??
    generators['@nx/angular']?.component?.style
  );
}

function packageName(tree: Tree, root: string): string | undefined {
  const path = `/${join(root, 'package.json')}`;
  return tree.exists(path)
    ? readJson<{ name?: string }>(tree, path).name
    : undefined;
}

function baseName(root: string): string {
  return root.split('/').at(-1) || 'app';
}

function replaceTokens(text: string, root: string): string {
  return text
    .replace(/^\{workspaceRoot\}\//, '')
    .replace(/^\{projectRoot\}\//, root && `${root}/`);
}

/** Changes each string of a JSON value. */
function mapStrings<T>(value: T, change: (text: string) => string): T {
  return JSON.parse(JSON.stringify(value), (_, item) =>
    typeof item === 'string' ? change(item) : item,
  );
}

function join(folder: string, name: string): string {
  return folder ? `${folder}/${name}` : name;
}

/** Nx allows comments in its files. */
function readJson<T>(tree: Tree, path: string): T {
  return new JSONFile(tree, path).get([]) as T;
}
