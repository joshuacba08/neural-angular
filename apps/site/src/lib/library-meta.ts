import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

type PackageJsonShape = {
  version: string;
  name: string;
  description?: string;
  exports?: Record<string, unknown>;
  bin?: Record<string, string>;
  engines?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

function readWorkspacePackage(relativePath: string): PackageJsonShape {
  const fullPath = resolve(process.cwd(), relativePath);
  return JSON.parse(readFileSync(fullPath, 'utf-8')) as PackageJsonShape;
}

const uiPkg = readWorkspacePackage('../../packages/ui/package.json');
const ssrPkg = readWorkspacePackage('../../packages/ssr/package.json');
const adaptersPkg = readWorkspacePackage('../../packages/adapters/package.json');
const flowPkg = readWorkspacePackage('../../packages/flow/package.json');
const chartsPkg = readWorkspacePackage('../../packages/charts/package.json');
const editorPkg = readWorkspacePackage('../../packages/editor/package.json');
const schedulerPkg = readWorkspacePackage('../../packages/scheduler/package.json');
const mobilePkg = readWorkspacePackage('../../packages/mobile/package.json');
const mcpPkg = readWorkspacePackage('../../packages/mcp/package.json');
const cliPkg = readWorkspacePackage('../../packages/cli/package.json');

const uiIndexContent = readFileSync(
  resolve(process.cwd(), '../../packages/ui/src/index.ts'),
  'utf-8',
);

const uiExportedModules = (
  uiIndexContent.match(/^export\s+(?:\*|type\s+\{[\s\S]*?\})\s+from\s+['"]\.\/[^'"]+['"];/gm) ?? []
).filter((line) => !line.includes('./tokens/') && !line.includes('./theme/') && !line.includes('./overlay/') && !line.includes('./ai/'));

const uiExportKeys = Object.keys(uiPkg.exports ?? {});
const uiStyleExports = uiExportKeys.filter((entry) => entry.startsWith('./styles'));

const ssrEntryPoints = Object.keys(ssrPkg.exports ?? {}).filter(
  (entry) => entry !== './package.json',
);

const adaptersEntryPoints = Object.keys(adaptersPkg.exports ?? {}).filter(
  (entry) => entry !== './package.json',
);

const adaptersBinCommands = Object.keys(adaptersPkg.bin ?? {});

const flowEntryPoints = Object.keys(flowPkg.exports ?? {}).filter(
  (entry) => entry !== './package.json',
);

const chartsEntryPoints = Object.keys(chartsPkg.exports ?? {}).filter(
  (entry) => entry !== './package.json',
);

const schedulerEntryPoints = Object.keys(schedulerPkg.exports ?? {});

const editorEntryPoints = Object.keys(editorPkg.exports ?? {}).filter(
  (entry) => entry !== './package.json',
);

export const ecosystemMeta = {
  ui: {
    name: uiPkg.name,
    version: uiPkg.version,
    description:
      uiPkg.description ??
      'Angular-first UI component library with dark-mode design tokens and Angular CDK overlays.',
    angularRange: uiPkg.peerDependencies?.['@angular/core'] ?? '^22.0.0',
    nodeRange: uiPkg.engines?.node ?? '>=20',
    styleExports: uiStyleExports.length,
    moduleCount: uiExportedModules.length,
    formControlCount: 27,
  },
  ssr: {
    name: ssrPkg.name,
    version: ssrPkg.version,
    description:
      ssrPkg.description ??
      'Angular-first SSR, hydration, route rules, cache policy, request context, and server security helpers.',
    angularRange: ssrPkg.peerDependencies?.['@angular/core'] ?? '^21.0.0 || ^22.0.0',
    nodeRange: ssrPkg.engines?.node ?? '>=22.12.0',
    entryPoints: ssrEntryPoints,
    entryPointCount: ssrEntryPoints.length,
  },
  adapters: {
    name: adaptersPkg.name,
    version: adaptersPkg.version,
    description:
      adaptersPkg.description ??
      'Deployment adapters, secret scanning, and canary verification for Neural Angular SSR applications.',
    angularRange: adaptersPkg.peerDependencies?.['@angular/core'] ?? '^22.0.1',
    nodeRange: adaptersPkg.engines?.node ?? '>=22.12.0',
    entryPoints: adaptersEntryPoints,
    entryPointCount: adaptersEntryPoints.length,
    cliCommands: adaptersBinCommands,
    cliCommandCount: adaptersBinCommands.length,
  },
  flow: {
    name: flowPkg.name,
    version: flowPkg.version,
    description:
      flowPkg.description ??
      'Angular-first node-based workflow and graph editor powered by Signals and a zero-dependency geometry engine.',
    angularRange: flowPkg.peerDependencies?.['@angular/core'] ?? '^21.0.0 || ^22.0.0',
    nodeRange: flowPkg.engines?.node ?? '>=20',
    entryPoints: flowEntryPoints,
    entryPointCount: flowEntryPoints.length,
  },
  charts: {
    name: chartsPkg.name,
    version: chartsPkg.version,
    description:
      chartsPkg.description ??
      'Unified Angular charting system powered by Apache ECharts 6 with dual SVG/Canvas rendering.',
    angularRange: chartsPkg.peerDependencies?.['@angular/core'] ?? '^21.0.0 || ^22.0.0',
    nodeRange: chartsPkg.engines?.node ?? '>=20',
    entryPoints: chartsEntryPoints,
    entryPointCount: chartsEntryPoints.length,
  },
  scheduler: {
    name: schedulerPkg.name,
    version: schedulerPkg.version,
    description: schedulerPkg.description ?? '',
    angularRange: schedulerPkg.peerDependencies?.['@angular/core'] ?? '^21.0.0 || ^22.0.0',
    nodeRange: schedulerPkg.engines?.node ?? '>=20',
    entryPoints: schedulerEntryPoints,
    entryPointCount: schedulerEntryPoints.length,
  },
  editor: {
    name: editorPkg.name,
    version: editorPkg.version,
    description:
      editorPkg.description ??
      'Typora-fluid + Notion-modular rich text and Markdown editor for Angular 22 powered by Tiptap v3 (ProseMirror) and Signals.',
    angularRange: editorPkg.peerDependencies?.['@angular/core'] ?? '^21.0.0 || ^22.0.0',
    nodeRange: editorPkg.engines?.node ?? '>=20',
    entryPoints: editorEntryPoints,
    entryPointCount: editorEntryPoints.length,
  },
  mobile: {
    name: mobilePkg.name,
    version: mobilePkg.version,
    angularRange: mobilePkg.peerDependencies?.['@angular/core'] ?? '^22.0.0',
    nodeRange: mobilePkg.engines?.node ?? '>=20',
  },
  mcp: {
    name: mcpPkg.name,
    version: mcpPkg.version,
    nodeRange: mcpPkg.engines?.node ?? '>=22.12.0',
  },
  cli: {
    name: cliPkg.name,
    version: cliPkg.version,
    nodeRange: cliPkg.engines?.node ?? '>=22.22.3',
  },
};

export const libraryMeta = {
  angularRange: ecosystemMeta.ui.angularRange,
  description: ecosystemMeta.ui.description,
  packageName: ecosystemMeta.ui.name,
  secondaryEntryPoints: ecosystemMeta.ui.moduleCount,
  styleExports: ecosystemMeta.ui.styleExports,
  version: ecosystemMeta.ui.version,
};
