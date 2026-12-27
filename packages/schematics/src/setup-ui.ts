import {
  chain,
  type Rule,
  type SchematicContext,
  type Tree,
} from '@angular-devkit/schematics';
import {
  addRootProvider,
  readWorkspace,
  updateWorkspace,
  type ProjectDefinition,
} from '@schematics/angular/utility';
import {
  appStylesheet,
  buildOptions,
  componentStyle,
  getApp,
  readText,
  setComponentStyle,
} from './apps.ts';
import { PACKAGES } from './packages.ts';
import {
  appSource,
  callsProvider,
  providersFile,
  registerProviders,
} from './providers.ts';
import { brokenSassSheet, loadStyles } from './styles.ts';
import {
  markIndex,
  themeConstant,
  themeModule,
  writeTheme,
  type UiTheme,
} from './theme.ts';

const UI = PACKAGES.ui.name;

export type UiStyle = 'css' | 'scss';

export interface UiSetupOptions {
  project: string;
  /** Without it, the app keeps the theme it has, or starts with the dark one. */
  theme?: UiTheme;
  /** Style language of the app. Without it, the app keeps the one it has. */
  style?: UiStyle;
}

/**
 * Loads the styles of Angular UI, and registers its theme, icons and overlays.
 * It keeps what the app already has, so it can run more than once. It does not
 * install packages.
 */
export function setupUi({ project, style, theme }: UiSetupOptions): Rule {
  return chain([
    (tree, context) =>
      updateWorkspace((workspace) => {
        const app = getApp(workspace, project);
        const broken = brokenSassSheet(tree, app);
        if (broken) {
          context.logger.warn(
            `Remove the import of ${UI}/styles from ${broken}. Sass cannot read it, and src/neural.css loads it now.`,
          );
        }
        if (style) changeStyle(tree, context, app, style);
        for (const styles of PACKAGES.ui.styles) loadStyles(tree, app, styles);
      }),
    addProviders(project, theme),
  ]);
}

function changeStyle(
  tree: Tree,
  context: SchematicContext,
  app: ProjectDefinition,
  style: UiStyle,
): void {
  if (componentStyle(app) !== style) {
    setComponentStyle(app, style);
    const options = buildOptions(app);
    if (style !== 'css' || options['inlineStyleLanguage']) {
      options['inlineStyleLanguage'] = style;
    }
  }

  const current = appStylesheet(app);
  if (!current || current.endsWith(`.${style}`)) return;
  const renamed = current.replace(/\.\w+$/, `.${style}`);
  if (!canRename(readText(tree, current), style) || tree.exists(renamed)) {
    context.logger.warn(
      `${current} keeps its name, because its content may not work as ${style.toUpperCase()}. New components use ${style.toUpperCase()}.`,
    );
    return;
  }
  tree.rename(current, renamed);
  // The test target can list the same stylesheet.
  for (const target of app.targets.values()) {
    const styles = target.options?.['styles'];
    if (target.options && Array.isArray(styles)) {
      target.options['styles'] = styles.map((entry) =>
        entry === current ? renamed : entry,
      );
    }
  }
}

/**
 * CSS is valid SCSS, except for imports and Tailwind, which Sass would read.
 * The other way is only safe for a file without rules.
 */
function canRename(content: string, style: UiStyle): boolean {
  return style === 'scss'
    ? !/@(import|tailwind|theme|apply|plugin|config|source|utility)\b/.test(
        content,
      )
    : content.replace(/\/\*[\s\S]*?\*\//g, '').trim() === '';
}

function addProviders(projectName: string, chosen?: UiTheme): Rule {
  return async (tree, context) => {
    const target = await providersFile(tree, projectName);
    const source = appSource(
      tree,
      getApp(await readWorkspace(tree), projectName),
    );
    const rules: Rule[] = [];

    if (callsProvider(source, 'provideNeuralTheme')) {
      if (chosen) {
        context.logger.warn(
          'The app already has a theme, so it does not change. Use "neural theme" to change it.',
        );
      }
    } else {
      const theme = chosen ?? { name: 'dark', colorScheme: 'dark' };
      const constant = themeConstant(theme);
      const module = themeModule(theme);
      writeTheme(tree, target, theme);
      rules.push(
        addRootProvider(projectName, ({ code, external }) =>
          theme.custom
            ? code`${external('provideNeuralTheme', UI)}({
      defaultTheme: ${external(constant, module)}.name,
      themes: [${external(constant, module)}],
    })`
            : code`${external('provideNeuralTheme', UI)}({ defaultTheme: '${theme.name}' })`,
        ),
        markIndex(projectName, theme),
      );
    }
    // This also puts the theme in a line of its own.
    const missing = ['provideNeuralIcons', 'provideNeuralOverlay'].filter(
      (provider) => !callsProvider(source, provider),
    );
    if (rules.length === 0 && missing.length === 0) return;
    return chain([...rules, registerProviders(projectName, missing, UI)]);
  };
}
