import { spawn } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { satisfies } from 'semver';
import adapters from '../../adapters/package.json' with { type: 'json' };
import charts from '../../charts/package.json' with { type: 'json' };
import editor from '../../editor/package.json' with { type: 'json' };
import flow from '../../flow/package.json' with { type: 'json' };
import mobile from '../../mobile/package.json' with { type: 'json' };
import { PACKAGES, type PackageId } from '../../schematics/src/index.ts';
import scheduler from '../../scheduler/package.json' with { type: 'json' };
import ssr from '../../ssr/package.json' with { type: 'json' };
import ui from '../../ui/package.json' with { type: 'json' };

export interface Manifest {
  name?: string;
  version?: string;
  packageManager?: string;
  workspaces?: unknown;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
}

export const PACKAGE_IDS = Object.keys(PACKAGES) as PackageId[];

const MANIFESTS: Record<PackageId, Manifest> = {
  ui,
  charts,
  flow,
  editor,
  scheduler,
  mobile,
};

/**
 * The Editor loads these with import() for its math, diagram and chart blocks.
 * They are not peer dependencies, but Angular does not build an app without them.
 */
export const EXTRA_PACKAGES: Partial<
  Record<PackageId, Record<string, string>>
> = {
  editor: { katex: '^0.19.1', mermaid: '^12.4.1', echarts: '^6.0.0' },
};

export const MANAGERS = ['npm', 'pnpm', 'yarn', 'bun'] as const;
export type PackageManager = (typeof MANAGERS)[number];

const LOCKFILES: Record<string, PackageManager> = {
  'pnpm-lock.yaml': 'pnpm',
  'yarn.lock': 'yarn',
  'bun.lock': 'bun',
  'bun.lockb': 'bun',
  'package-lock.json': 'npm',
};

/** The manager of the project. Without a sign of it, the one that runs the CLI. */
export function packageManager(cwd: string): PackageManager {
  const lockfile = Object.keys(LOCKFILES).find((file) =>
    existsSync(join(cwd, file)),
  );
  return (
    known(readManifest(cwd)?.packageManager) ??
    (lockfile ? LOCKFILES[lockfile] : undefined) ??
    known(process.env['npm_config_user_agent']) ??
    'npm'
  );
}

export function angularVersion(cwd: string): string {
  const version = installed('@angular/core', cwd)?.manifest.version;
  if (!version) {
    throw new Error(
      'Angular is not installed in this folder. Install the packages of the project first.',
    );
  }
  return version;
}

/** The range of Angular that a package needs, if this version is not in it. */
export function unsupportedAngular(
  id: PackageId,
  angular: string,
): string | undefined {
  const range = MANIFESTS[id].peerDependencies!['@angular/core'];
  return inRange(angular, range) ? undefined : range;
}

/** What the project lists in its package.json. */
export function listedPackages(cwd: string): Record<string, string> {
  const project = readManifest(cwd);
  return { ...project?.dependencies, ...project?.devDependencies };
}

/** The packages and what they need, without the ones that the project lists. */
export function missingPackages(
  cwd: string,
  ids: readonly PackageId[],
  angular: string,
): string[] {
  return missingFrom(listedPackages(cwd), ids, angular);
}

export function missingFrom(
  listed: Record<string, string>,
  ids: readonly PackageId[],
  angular: string,
): string[] {
  const ranges = new Map<string, string>();
  for (const id of ids) {
    const needs = { ...requiredPeers(MANIFESTS[id]), ...EXTRA_PACKAGES[id] };
    ranges.set(PACKAGES[id].name, '');
    for (const [name, range] of Object.entries(needs)) {
      if (!ranges.has(name)) ranges.set(name, range);
    }
  }
  return [...ranges]
    .filter(([name]) => !(name in listed))
    .map(([name, range]) => installSpec(name, range, angular));
}

/**
 * What to ask the package manager for. The Neural packages have the version that
 * this CLI was made with. Without it, pnpm skips the versions of the last day
 * and installs an older one, which may not have what the CLI writes.
 */
export function installSpec(
  name: string,
  range: string,
  angular: string,
): string {
  const neural = [...Object.values(MANIFESTS), ssr, adapters].find(
    (manifest) => manifest.name === name,
  );
  // The check of the CLI sets these while a version is not on npm yet: files
  // to install instead, or any version.
  const local = JSON.parse(process.env['NEURAL_LOCAL_PACKAGES'] ?? '{}')[name];
  if (local) return `${name}@${local}`;
  if (neural && process.env['NEURAL_ANY_VERSION']) return name;
  if (neural) return `${name}@^${neural.version}`;
  // Except for the CDK, Angular needs the same version in all its packages.
  return name.startsWith('@angular/') && name !== '@angular/cdk'
    ? `${name}@${angular}`
    : `${name}@${range}`;
}

export function requiredPeers(manifest: Manifest): Record<string, string> {
  return Object.fromEntries(
    Object.entries(manifest.peerDependencies ?? {}).filter(
      ([name]) => !manifest.peerDependenciesMeta?.[name]?.optional,
    ),
  );
}

export function inRange(version: string, range: string): boolean {
  return satisfies(version, range, { includePrerelease: true });
}

/** Finds a package the way Node does, without relying on its export map. */
export function installed(
  name: string,
  from: string,
): { folder: string; manifest: Manifest } | undefined {
  for (let folder = from; ; folder = dirname(folder)) {
    const candidate = join(folder, 'node_modules', name);
    const manifest = readManifest(candidate);
    // pnpm links the package to a folder that has its peers next to it.
    if (manifest) return { folder: realpathSync(candidate), manifest };
    if (dirname(folder) === folder) return undefined;
  }
}

export function installCommand(
  manager: PackageManager,
  packages: readonly string[],
  flags: readonly string[] = [],
): string {
  return [
    manager,
    manager === 'npm' ? 'install' : 'add',
    ...flags,
    // The quotes keep the ^ of a range, which the Windows shell removes.
    ...packages.map((name) => `"${name}"`),
  ].join(' ');
}

/** Some managers add nothing to the root of a monorepo without a flag. */
export function rootFlags(manager: PackageManager, cwd: string): string[] {
  if (manager === 'pnpm' && existsSync(join(cwd, 'pnpm-workspace.yaml'))) {
    return ['-w'];
  }
  const classic =
    manager === 'yarn' &&
    readManifest(cwd)?.workspaces &&
    !existsSync(join(cwd, '.yarnrc.yml'));
  return classic ? ['-W'] : [];
}

/** Runs the command. Rejects with what it printed if it fails. */
export function run(command: string, cwd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    // Package managers are .cmd files on Windows, which need a shell.
    const child = spawn(command, {
      cwd,
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    child.on('error', reject);
    child.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error(output.trim())),
    );
  });
}

function known(value = ''): PackageManager | undefined {
  return MANAGERS.find((name) => value.startsWith(name));
}

function readManifest(folder: string): Manifest | undefined {
  try {
    return JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'));
  } catch {
    return undefined;
  }
}
