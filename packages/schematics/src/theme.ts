import {
  chain,
  SchematicsException,
  type Rule,
  type Tree,
} from '@angular-devkit/schematics';
import {
  readWorkspace,
  type ProjectDefinition,
} from '@schematics/angular/utility';
import ts from 'typescript';
import { buildOptions, getApp, readText, sourceRoot } from './apps.ts';
import { PACKAGES } from './packages.ts';
import { appFiles } from './providers.ts';

export interface UiTheme {
  /** `dark`, `light`, `system` or the name of a custom theme. */
  name: string;
  /** The system theme has none. */
  colorScheme?: 'dark' | 'light';
  /** Only for a custom theme: what `defineNeuralTheme()` receives. */
  custom?: { label: string; radiusMd: number; colors: Record<string, string> };
}

/**
 * Changes the theme of an app that already calls `provideNeuralTheme()`. The
 * themes that it had stay registered, so the app can still switch to them.
 */
export function setTheme(project: string, theme: UiTheme): Rule {
  return chain([
    async (tree) => {
      const app = getApp(await readWorkspace(tree), project);
      const { path, source, call } = findThemeCall(tree, app);
      const edits = [
        ...configure(path, source, call, theme),
        ...importTheme(source, theme),
      ].sort((a, b) => b.start - a.start);
      let text = source.text;
      for (const { start, end, content } of edits) {
        text = text.slice(0, start) + content + text.slice(end);
      }
      if (text !== source.text) tree.overwrite(path, text);
      writeTheme(tree, path, theme);
    },
    markIndex(project, theme),
  ]);
}

export function themeConstant({ name }: UiTheme): string {
  return `${name.replace(/-([a-z0-9])/g, (_, char: string) => char.toUpperCase())}Theme`;
}

/** What the file with the providers imports. */
export function themeModule({ name }: UiTheme): string {
  return `./${name}.theme`;
}

/** Writes a custom theme next to the file with the providers. */
export function writeTheme(tree: Tree, target: string, theme: UiTheme): void {
  if (!theme.custom) return;
  const { label, radiusMd, colors } = theme.custom;
  const path = `${target.slice(0, target.lastIndexOf('/') + 1)}${theme.name}.theme.ts`;
  const content = [
    `import { defineNeuralTheme } from '${PACKAGES.ui.name}';`,
    '',
    `export const ${themeConstant(theme)} = defineNeuralTheme({`,
    `  name: '${theme.name}',`,
    `  label: '${label.replace(/[\\']/g, '\\$&')}',`,
    `  colorScheme: '${theme.colorScheme}',`,
    `  radiusMd: ${radiusMd},`,
    '  colors: {',
    ...Object.entries(colors).map(([key, value]) => `    ${key}: '${value}',`),
    '  },',
    '});',
    '',
  ].join('\n');
  if (tree.exists(path)) tree.overwrite(path, content);
  else tree.create(path, content);
}

/**
 * The theme starts with the app, so a page without this attribute is dark until
 * then. It shows most with server rendering and a light theme.
 */
export function markIndex(project: string, { colorScheme }: UiTheme): Rule {
  return async (tree) => {
    const app = getApp(await readWorkspace(tree), project);
    const index = buildOptions(app)['index'] as
      | string
      | { input: string }
      | undefined;
    const path =
      (typeof index === 'object' ? index.input : index) ||
      `${sourceRoot(app)}/index.html`;
    const html = readText(tree, path);
    const marked = html.replace(/<html\b[^>]*>/i, (tag) => {
      const clean = tag.replace(/\s+data-n-theme=("[^"]*"|'[^']*')/, '');
      return colorScheme
        ? clean.replace(/^<html/i, `$& data-n-theme="${colorScheme}"`)
        : clean;
    });
    if (marked !== html) tree.overwrite(path, marked);
  };
}

interface Edit {
  start: number;
  end: number;
  content: string;
}

function findThemeCall(tree: Tree, app: ProjectDefinition) {
  for (const { path, text } of appFiles(tree, app)) {
    if (!text.includes('provideNeuralTheme')) continue;
    const source = ts.createSourceFile(
      path,
      text,
      ts.ScriptTarget.Latest,
      true,
    );
    const find = (node: ts.Node): ts.CallExpression | undefined =>
      ts.isCallExpression(node) &&
      node.expression.getText() === 'provideNeuralTheme'
        ? node
        : ts.forEachChild(node, find);
    const call = find(source);
    if (call) return { path, source, call };
  }
  throw new SchematicsException(
    'The app does not call provideNeuralTheme(), so it has no theme to change.',
  );
}

/** Sets `defaultTheme`, and adds a custom theme to `themes`. */
function configure(
  path: string,
  source: ts.SourceFile,
  call: ts.CallExpression,
  theme: UiTheme,
): Edit[] {
  const constant = themeConstant(theme);
  const name = theme.custom ? `${constant}.name` : `'${theme.name}'`;
  const insert = (start: number, content: string): Edit => ({
    start,
    end: start,
    content,
  });

  const [options] = call.arguments;
  if (!options) {
    const themes = theme.custom ? `, themes: [${constant}]` : '';
    return [insert(call.arguments.pos, `{ defaultTheme: ${name}${themes} }`)];
  }
  const unsupported = new SchematicsException(
    `${path} configures provideNeuralTheme() in a way that this command cannot change. Set defaultTheme and themes there.`,
  );
  if (!ts.isObjectLiteralExpression(options)) throw unsupported;

  const missing: string[] = [];
  const edits: Edit[] = [];
  const property = (key: string) =>
    options.properties.find((item) => item.name?.getText() === key);

  const current = property('defaultTheme');
  if (!current) {
    missing.push(`defaultTheme: ${name},`);
  } else if (ts.isPropertyAssignment(current)) {
    const { initializer } = current;
    edits.push({
      start: initializer.getStart(),
      end: initializer.end,
      content: name,
    });
  } else {
    throw unsupported;
  }

  if (theme.custom) {
    const themes = property('themes');
    if (!themes) {
      missing.push(`themes: [${constant}],`);
    } else if (
      ts.isPropertyAssignment(themes) &&
      ts.isArrayLiteralExpression(themes.initializer)
    ) {
      const { elements } = themes.initializer;
      if (!elements.some((item) => item.getText() === constant)) {
        edits.push(
          insert(
            elements.at(-1)?.end ?? elements.pos,
            elements.length > 0 ? `, ${constant}` : constant,
          ),
        );
      }
    } else {
      throw unsupported;
    }
  }

  if (missing.length > 0) {
    // The same space as before the first option, in one line or in several.
    const start = options.getStart() + 1;
    const [space] = /^\s*/.exec(source.text.slice(start))!;
    edits.push(insert(start, missing.map((item) => space + item).join('')));
  }
  return edits;
}

function importTheme(source: ts.SourceFile, theme: UiTheme): Edit[] {
  const constant = themeConstant(theme);
  const imports = source.statements.filter(ts.isImportDeclaration);
  const imported = imports.some(({ importClause }) => {
    const names = importClause?.namedBindings;
    return (
      names &&
      ts.isNamedImports(names) &&
      names.elements.some(({ name }) => name.text === constant)
    );
  });
  if (!theme.custom || imported) return [];
  const eol = source.text.includes('\r\n') ? '\r\n' : '\n';
  // The call needs an import of Angular UI, so there is always one.
  const { end } = imports.at(-1)!;
  return [
    {
      start: end,
      end,
      content: `${eol}import { ${constant} } from '${themeModule(theme)}';`,
    },
  ];
}
