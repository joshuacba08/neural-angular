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
  /(\.(css|scss|sass|less)|^app\.config.*\.ts|^main.*\.ts|^(angular|project)\.json)$/;
const MAX_ENTRIES = 20_000;

/** Describes the project: versions, styles and providers already set up. */
export function describeProject(
  project: string,
  knowledge: readonly DomainKnowledge[],
): string {
  const files = setupFiles(project);
  const filesWith = (text: string) =>
    files.filter((file) => file.text.includes(text)).map(({ path }) => path);
  const lines = ['# Project', `Folder: ${project}`];

  if (!readJson(join(project, 'package.json'))) {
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
      const files = [
        ...filesWith(`${name}/styles`),
        ...filesWith(`${name}/src/styles`),
      ];
      lines.push(
        files.length > 0
          ? `Styles: loaded in ${files.join(', ')}`
          : `Styles: not found. If you use this package, add this to the global stylesheet: @import '${name}/styles';`,
      );
    }
    for (const [provider, purpose] of providers) {
      const files = filesWith(provider);
      lines.push(
        files.length > 0
          ? `${provider}(): in ${files.join(', ')}`
          : `${provider}(): not found. If you use this package, add it to the app config for ${purpose}.`,
      );
    }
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
