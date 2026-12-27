import { chain, type Rule } from '@angular-devkit/schematics';
import { readWorkspace, updateWorkspace } from '@schematics/angular/utility';
import { getApp } from './apps.ts';
import { PACKAGES, type PackageId } from './packages.ts';
import { appSource, callsProvider, registerProviders } from './providers.ts';
import { loadStyles } from './styles.ts';

/**
 * Loads the styles and registers the providers of packages that need no
 * choices. For Angular UI, use `setupUi()`. It keeps what the app already has,
 * and does not install packages.
 */
export function addPackages(
  project: string,
  ids: readonly Exclude<PackageId, 'ui'>[],
): Rule {
  return chain([
    (tree) =>
      updateWorkspace((workspace) => {
        const app = getApp(workspace, project);
        for (const styles of ids.flatMap((id) => PACKAGES[id].styles)) {
          loadStyles(tree, app, styles);
        }
      }),
    async (tree) => {
      const source = appSource(
        tree,
        getApp(await readWorkspace(tree), project),
      );
      return chain(
        ids.flatMap((id) => {
          const missing = PACKAGES[id].providers.filter(
            (provider) => !callsProvider(source, provider),
          );
          return missing.length > 0
            ? [registerProviders(project, missing, PACKAGES[id].name)]
            : [];
        }),
      );
    },
  ]);
}
