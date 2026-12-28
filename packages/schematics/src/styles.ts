import type { Tree } from '@angular-devkit/schematics';
import type { ProjectDefinition } from '@schematics/angular/utility';
import {
  buildOptions,
  readText,
  sourceRoot,
  stylesheets,
  TAILWIND_IMPORT,
  tailwindSheet,
} from './apps.ts';
import { PACKAGES } from './packages.ts';

const UI_STYLES = PACKAGES.ui.styles[0];
/** Sass reads this import itself, and does not find the files that it imports. */
const BROKEN_SASS =
  /@(?:use|import)\s+['"]@neuralangular\/angular-ui\/styles['"]/;
const IMPORT = /@import\s+(?:url\([^)]*\)|"[^"]*"|'[^']*')[^;]*;/g;

/** The stylesheet with an import of Angular UI that Sass cannot read. */
export function brokenSassSheet(
  tree: Tree,
  app: ProjectDefinition,
): string | undefined {
  return stylesheets(app).find(
    (path) => /\.s[ac]ss$/.test(path) && BROKEN_SASS.test(readText(tree, path)),
  );
}

/** Whether a global stylesheet, or a local one that it imports, loads the styles. */
export function hasStyles(
  tree: Tree,
  app: ProjectDefinition,
  styles: string,
): boolean {
  // The package also has stylesheets for each part, and the files in src.
  const name = styles.replace(/\/(styles|dist\/.*)$/, '');
  const pattern = new RegExp(
    `${name.replaceAll('/', '\\/')}\\/(?:src\\/)?(?:styles|dist\\/katex)`,
  );
  const seen = new Set<string>();
  const loads = (path: string): boolean => {
    if (seen.has(path)) return false;
    seen.add(path);
    if (pattern.test(path)) return true;
    const text = readText(tree, path)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\.s[ac]ss$/.test(path) ? BROKEN_SASS : /$^/, '');
    if (pattern.test(text)) return true;
    const folder = path.slice(0, path.lastIndexOf('/') + 1);
    return [...text.matchAll(/@import\s+(?:url\()?['"](\.[^'"]+)['"]/g)].some(
      ([, local]) =>
        loads(new URL(local, `file:///${folder}`).pathname.slice(1)),
    );
  };
  return stylesheets(app).some(loads);
}

/**
 * The styles go in a .css file of their own, which works the same in an app
 * with CSS or SCSS and leaves the stylesheet of the app as it is.
 */
export function loadStyles(
  tree: Tree,
  app: ProjectDefinition,
  styles: string,
): void {
  if (hasStyles(tree, app, styles)) return;

  const tailwind = tailwindSheet(tree, app);
  if (tailwind && styles === UI_STYLES) {
    tree.overwrite(
      tailwind,
      readText(tree, tailwind).replace(
        TAILWIND_IMPORT,
        (line) => `${line}\n@import '${styles}/tailwind';`,
      ),
    );
    return;
  }

  const path = `${sourceRoot(app)}/neural.css`;
  if (tree.exists(path)) {
    tree.overwrite(path, addImport(tree.readText(path), styles));
  } else {
    tree.create(path, addImport('', styles));
  }
  // First, so that the stylesheet of the app can change the tokens.
  const options = buildOptions(app);
  const entries = (options['styles'] ?? []) as (string | object)[];
  if (!entries.includes(path)) options['styles'] = [path, ...entries];
}

/** CSS ignores an import after a rule, so it goes after the last import. */
function addImport(content: string, styles: string): string {
  const line = `@import '${styles}';`;
  const last = [...content.matchAll(IMPORT)].at(-1);
  if (!last) return `${line}\n${content}`;
  const end = last.index + last[0].length;
  return `${content.slice(0, end)}\n${line}${content.slice(end)}`;
}
