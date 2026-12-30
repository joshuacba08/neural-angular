import { chain, type Rule } from '@angular-devkit/schematics';
import {
  addDependency,
  DependencyType,
  InstallBehavior,
  updateWorkspace,
} from '@schematics/angular/utility';
import { buildOptions, getApp, sourceRoot } from './apps.ts';

const PACKAGES = {
  tailwindcss: '^4.1.12',
  '@tailwindcss/postcss': '^4.1.12',
  postcss: '^8.5.3',
};

/**
 * Adds Tailwind CSS v4 to a new app. It goes in a .css file of its own, because
 * Tailwind does not read Sass. It does not install packages.
 */
export function setupTailwind(projectName: string): Rule {
  return chain([
    (tree) =>
      updateWorkspace((workspace) => {
        const app = getApp(workspace, projectName);
        const path = `${sourceRoot(app)}/tailwind.css`;
        tree.create(path, "@import 'tailwindcss';\n");
        tree.create(
          `${app.root ? `${app.root}/` : ''}.postcssrc.json`,
          `${JSON.stringify({ plugins: { '@tailwindcss/postcss': {} } }, null, 2)}\n`,
        );
        const options = buildOptions(app);
        options['styles'] = [
          path,
          ...((options['styles'] ?? []) as (string | object)[]),
        ];
      }),
    ...Object.entries(PACKAGES).map(([name, version]) =>
      addDependency(name, version, {
        type: DependencyType.Dev,
        install: InstallBehavior.None,
      }),
    ),
  ]);
}
