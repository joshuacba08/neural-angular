import type { Tree } from '@angular-devkit/schematics';
import { readWorkspace } from '@schematics/angular/utility';
import { getApp } from './apps.ts';
import { PACKAGES, type PackageId } from './packages.ts';
import { appSource, callsProvider } from './providers.ts';
import { brokenSassSheet, hasStyles } from './styles.ts';

export interface PackageStatus {
  /** Whether the code of the app imports the package. */
  used: boolean;
  missingStyles: string[];
  missingProviders: string[];
  /** Stylesheet with an import of the package that Sass cannot read. */
  brokenSass?: string;
}

/** What an app still needs to use each package. */
export async function inspectApp(
  tree: Tree,
  project: string,
): Promise<Record<PackageId, PackageStatus>> {
  const app = getApp(await readWorkspace(tree), project);
  const source = appSource(tree, app);
  const status = (id: PackageId): PackageStatus => {
    const { name, styles, providers } = PACKAGES[id];
    return {
      used: new RegExp(`['"]${name}(?:/[^'"]*)?['"]`).test(source),
      missingStyles: styles.filter((path) => !hasStyles(tree, app, path)),
      missingProviders: providers.filter(
        (provider) => !callsProvider(source, provider),
      ),
      brokenSass: id === 'ui' ? brokenSassSheet(tree, app) : undefined,
    };
  };
  return {
    ui: status('ui'),
    charts: status('charts'),
    flow: status('flow'),
    editor: status('editor'),
    scheduler: status('scheduler'),
    mobile: status('mobile'),
  };
}
