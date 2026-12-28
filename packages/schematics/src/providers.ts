import { chain, type Rule, type Tree } from '@angular-devkit/schematics';
import {
  addRootProvider,
  type ProjectDefinition,
} from '@schematics/angular/utility';
import {
  getAppModulePath,
  isStandaloneApp,
} from '@schematics/angular/utility/ng-ast-utils';
import { findAppConfig } from '@schematics/angular/utility/standalone/app_config';
import {
  findBootstrapApplicationCall,
  getMainFilePath,
} from '@schematics/angular/utility/standalone/util';
import { sourceRoot } from './apps.ts';

/** The TypeScript files of the app, without its tests. */
export function appFiles(
  tree: Tree,
  app: ProjectDefinition,
): { path: string; text: string }[] {
  const files: { path: string; text: string }[] = [];
  tree.getDir(sourceRoot(app)).visit((path) => {
    if (/\.ts$/.test(path) && !/\.(spec|test|d)\.ts$/.test(path)) {
      // readText() fails if one file has another encoding.
      files.push({
        path: path.slice(1),
        text: tree.read(path)?.toString() ?? '',
      });
    }
  });
  return files;
}

export function appSource(tree: Tree, app: ProjectDefinition): string {
  return appFiles(tree, app)
    .map(({ text }) => text)
    .join('\n');
}

export function callsProvider(source: string, provider: string): boolean {
  return source.includes(`${provider}(`);
}

/** Registers providers that take no options. */
export function registerProviders(
  project: string,
  providers: readonly string[],
  from: string,
): Rule {
  return chain([
    ...providers.map((provider) =>
      addRootProvider(
        project,
        ({ code, external }) => code`${external(provider, from)}()`,
      ),
    ),
    async (tree) => breakLines(tree, await providersFile(tree, project)),
  ]);
}

/** The file with the providers of the app: its config, main file or module. */
export async function providersFile(
  tree: Tree,
  project: string,
): Promise<string> {
  const main = await getMainFilePath(tree, project);
  const path = isStandaloneApp(tree, main)
    ? (findAppConfig(findBootstrapApplicationCall(tree, main), tree, main)
        ?.filePath ?? main)
    : getAppModulePath(tree, main);
  // Angular joins this path with the separator of the system.
  return path.replaceAll('\\', '/').replace(/^\//, '');
}

/** Angular adds each provider at the end of the last line. */
function breakLines(tree: Tree, path: string): void {
  const text = tree.readText(path);
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/).flatMap((line) => {
    const parts = line.split(/, (?=provideNeural\w+\()/);
    const [indent] = /^\s*/.exec(line)!;
    return [parts[0], ...parts.slice(1).map((part) => indent + part)].map(
      (part, index) => (index < parts.length - 1 ? `${part},` : part),
    );
  });
  const result = lines.join(eol);
  if (result !== text) tree.overwrite(path, result);
}
