import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isReadable, type ApiManifest } from './manifest.ts';

export const DOMAINS = ['ui', 'flow', 'charts', 'editor', 'scheduler', 'mobile'] as const;
export type Domain = (typeof DOMAINS)[number];

export const PACKAGE_OF: Record<Domain, string> = {
  ui: '@neuralangular/angular-ui',
  flow: '@neuralangular/angular-flow',
  charts: '@neuralangular/angular-charts',
  editor: '@neuralangular/angular-editor',
  scheduler: '@neuralangular/angular-scheduler',
  mobile: '@neuralangular/angular-mobile',
};

export interface DomainKnowledge {
  domain: Domain;
  manifest: ApiManifest;
  /** Version of the package that the manifest describes. */
  version: string;
  /** Where the manifest was read from. */
  origin: 'installed' | 'bundled';
  /** Version in the project, when the package is installed there. */
  installedVersion?: string;
}

interface BundledKnowledge {
  version: string;
  manifest: ApiManifest;
}

export const knowledgeFolder = join(
  dirname(fileURLToPath(import.meta.url)),
  'knowledge',
);

/**
 * Reads the API of a package as installed in the project. Falls back to the
 * copy bundled with this server when the package is missing, or when its
 * version has no manifest that this server can read.
 */
export function loadKnowledge(
  domain: Domain,
  project: string,
): DomainKnowledge {
  const folder = findPackage(PACKAGE_OF[domain], project);
  const installedVersion = folder
    ? readJson<{ version: string }>(join(folder, 'package.json'))?.version
    : undefined;
  if (folder && installedVersion) {
    const manifest = readJson<unknown>(join(folder, 'ai/manifest.json'));
    if (isReadable(manifest)) {
      return {
        domain,
        manifest,
        version: installedVersion,
        origin: 'installed',
        installedVersion,
      };
    }
  }
  const path = join(knowledgeFolder, `${domain}.json`);
  const bundled = readJson<BundledKnowledge>(path);
  if (!bundled) throw new Error(`Cannot read ${path}. Reinstall the server.`);
  return { domain, ...bundled, origin: 'bundled', installedVersion };
}

/** Says which API an answer describes, and warns when it may not match. */
export function describeOrigin(knowledge: DomainKnowledge): string {
  const { domain, version, origin, installedVersion } = knowledge;
  const name = `${PACKAGE_OF[domain]} ${version}`;
  if (origin === 'installed') return `${name} (installed in this project)`;
  return installedVersion
    ? `${name} (bundled with this server). The project has ${installedVersion}, which has no readable manifest, so details may differ.`
    : `${name} (bundled with this server). The package is not installed in this project.`;
}

/** Finds a package the way Node does, without relying on its export map. */
export function findPackage(name: string, from: string): string | undefined {
  let folder = from;
  for (;;) {
    const candidate = join(folder, 'node_modules', name);
    if (existsSync(join(candidate, 'package.json'))) return candidate;
    const parent = dirname(folder);
    if (parent === folder) return undefined;
    folder = parent;
  }
}

export function readJson<T>(path: string): T | undefined {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as T;
  } catch {
    return undefined;
  }
}
