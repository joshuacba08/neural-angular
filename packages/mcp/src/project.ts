import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import {
  describeOrigin,
  findPackage,
  PACKAGE_OF,
  readJson,
  type Domain,
  type DomainKnowledge,
} from './knowledge.ts';

const OTHER_PACKAGES = [
  '@angular/core',
  '@angular/ssr',
  '@neuralangular/angular-ssr',
  '@neuralangular/angular-adapters',
];
interface Setup {
  /** What the package is for. */
  use: string;
  /** Packages that the app must install with it. */
  peers?: string[];
  /** Whether the components need the global stylesheet. */
  styles?: boolean;
  /** Functions for the app config, and what each one is for. */
  providers?: [name: string, use: string][];
}

const SETUP: Record<Domain, Setup> = {
  ui: {
    use: 'components, forms and layouts',
    styles: true,
    providers: [
      ['provideNeuralTheme', 'the theme'],
      ['provideNeuralIcons', 'icons'],
      ['provideNeuralOverlay', 'dialogs, menus, tooltips and other overlays'],
    ],
  },
  flow: { use: 'node and workflow editors', styles: true },
  charts: {
    use: 'charts and dashboard cards',
    peers: ['echarts'],
  },
  editor: {
    use: 'rich text and Markdown editing',
    peers: [
      '@tiptap/core',
      '@tiptap/pm',
      '@tiptap/starter-kit',
      '@tiptap/extensions',
      '@tiptap/extension-table',
      '@tiptap/extension-list',
      '@tiptap/extension-highlight',
      '@tiptap/extension-image',
      '@tiptap/extension-typography',
    ],
    styles: true,
  },
  scheduler: {
    use: 'calendars of events with month, week, day, agenda, year and timeline views, recurring events, bookings, categories, context menus and iCalendar files',
    styles: true,
  },
  mobile: {
    use: 'Android and iOS apps with Capacitor',
    peers: [
      '@capacitor/core',
      '@capacitor/app',
      '@capacitor/keyboard',
      '@capacitor/haptics',
    ],
    providers: [
      ['provideNeuralMobile', 'the back button, system bars and keyboard'],
    ],
  },
};
const SKIPPED_FOLDERS = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  'tmp',
]);
const SETUP_FILE =
  /(\.(css|scss|sass|less)|^app\.config.*\.ts|^main.*\.ts|\.routes(\.server)?\.ts$|\.theme\.ts$|^(angular|project)\.json)$/;
const MAX_ENTRIES = 20_000;

/** Describes the project: versions, styles, theme, SSR and providers already set up. */
export function describeProject(
  project: string,
  knowledge: readonly DomainKnowledge[],
): string {
  const files = setupFiles(project);
  const filesWith = (text: string) =>
    files.filter((file) => file.text.includes(text)).map(({ path }) => path);
  const filesMatching = (pattern: RegExp) =>
    files.filter((file) => pattern.test(file.text)).map(({ path }) => path);
  const lines = ['# Project', `Folder: ${project}`];
  const pkg = readJson<{
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  }>(join(project, 'package.json'));

  if (!pkg) {
    lines.push(
      'This folder has no package.json. Start the server with --project <folder> to read another one.',
    );
  }
  for (const name of OTHER_PACKAGES) {
    lines.push(`- ${name}: ${versionOf(name, project) ?? 'not installed'}`);
  }

  for (const entry of knowledge) {
    const name = PACKAGE_OF[entry.domain];
    const { use, peers = [], styles, providers = [] } = SETUP[entry.domain];
    lines.push('', `## ${name}`, `API: ${describeOrigin(entry)}`);
    if (!entry.installedVersion) {
      lines.push(
        `If you need ${use}, install ${[name, ...peers].join(' ')} with the package manager of the project.`,
      );
    }
    if (styles) {
      const matched = [
        ...filesWith(`${name}/styles`),
        ...filesWith(`${name}/src/styles`),
      ];
      lines.push(
        matched.length > 0
          ? `Styles: loaded in ${matched.join(', ')}`
          : `Styles: not found. If you use this package, add this to the global stylesheet: @import '${name}/styles';`,
      );
    }
    for (const [provider, purpose] of providers) {
      const matched = filesWith(provider);
      lines.push(
        matched.length > 0
          ? `${provider}(): in ${matched.join(', ')}`
          : `${provider}(): not found. If you use this package, add it to the app config for ${purpose}.`,
      );
    }
  }

  lines.push('', '## Design & runtime environment');
  const allDeps = { ...pkg?.dependencies, ...pkg?.devDependencies };
  const hasTailwind =
    Boolean(allDeps?.['tailwindcss']) ||
    filesMatching(/@import\s+['"]tailwindcss['"]|@tailwind\b/).length > 0;
  lines.push(
    `- Tailwind CSS: ${hasTailwind ? 'detected (use --n-* tokens for colors/surfaces rather than hardcoded palette classes)' : 'not detected (use CSS with --n-* custom properties)'}`,
  );

  const customThemeFiles = filesWith('defineNeuralTheme');
  const defaultThemeMatch = files
    .map((file) => /\bdefaultTheme\s*:\s*['"]([^'"]+)['"]/.exec(file.text)?.[1])
    .find(Boolean);
  const motionMatch = files
    .map((file) => /\bmotionScheme\s*:\s*['"]([^'"]+)['"]/.exec(file.text)?.[1])
    .find(Boolean);
  const tokenOverrideFiles = files
    .filter((file) => /\.(css|scss|sass|less)$/.test(file.path))
    .filter((file) => /--n-[a-z0-9-]+\s*:/.test(file.text))
    .map(({ path }) => path);
  lines.push(
    `- Theme config: defaultTheme=${defaultThemeMatch ?? 'default (dark)'}, motionScheme=${motionMatch ?? 'default (standard)'}${customThemeFiles.length > 0 ? `, custom themes in ${customThemeFiles.join(', ')}` : ''}`,
  );
  if (tokenOverrideFiles.length > 0) {
    lines.push(`- CSS token overrides: ${tokenOverrideFiles.join(', ')}`);
  }

  const ssrFiles = files
    .filter((file) => /\.routes\.server\.ts$/.test(file.path))
    .map(({ path }) => path);
  const hasSsr =
    Boolean(versionOf('@angular/ssr', project)) ||
    Boolean(versionOf('@neuralangular/angular-ssr', project)) ||
    ssrFiles.length > 0;
  lines.push(
    `- SSR: ${hasSsr ? `enabled${ssrFiles.length > 0 ? ` (${ssrFiles.join(', ')})` : ''} — guard browser globals with isPlatformBrowser() or afterNextRender()` : 'not detected (still prefer SSR-safe patterns)'}`,
  );

  const routeFiles = files
    .filter((file) => /\.routes\.ts$/.test(file.path))
    .map(({ path }) => path);
  if (routeFiles.length > 0) {
    lines.push(`- Routes: ${routeFiles.join(', ')}`);
  }

  return lines.join('\n');
}

function versionOf(name: string, project: string): string | undefined {
  const folder = findPackage(name, project);
  return folder
    ? readJson<{ version: string }>(join(folder, 'package.json'))?.version
    : undefined;
}

/** Stylesheets, app configs and workspace files of the project. */
function setupFiles(project: string): { path: string; text: string }[] {
  const found: { path: string; text: string }[] = [];
  const pending = [project];
  let visited = 0;
  for (
    let folder = pending.pop();
    folder !== undefined && visited < MAX_ENTRIES;
    folder = pending.pop()
  ) {
    for (const entry of readFolder(folder)) {
      visited += 1;
      const path = join(folder, entry.name);
      if (entry.isDirectory()) {
        if (!SKIPPED_FOLDERS.has(entry.name) && !entry.name.startsWith('.')) {
          pending.push(path);
        }
      } else if (entry.isFile() && SETUP_FILE.test(entry.name)) {
        found.push({
          path: relative(project, path).replaceAll('\\', '/'),
          text: readText(path),
        });
      }
    }
  }
  return found.sort((a, b) => (a.path < b.path ? -1 : 1));
}

// A folder or file without read permission has nothing to report.
function readFolder(folder: string) {
  try {
    return readdirSync(folder, { withFileTypes: true });
  } catch {
    return [];
  }
}

function readText(path: string): string {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return '';
  }
}
