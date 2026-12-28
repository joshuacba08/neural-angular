import { styleText } from 'node:util';
import { log, outro } from '@clack/prompts';
import {
  inspectApp,
  PACKAGES,
  type PackageId,
  type PackageStatus,
} from '../../schematics/src/index.ts';
import {
  EXTRA_PACKAGES,
  inRange,
  installCommand,
  installed,
  installSpec,
  listedPackages,
  PACKAGE_IDS,
  requiredPeers,
  rootFlags,
} from './packages.ts';
import {
  CLI,
  findApp,
  openWorkspace,
  welcome,
  type WorkspaceInfo,
} from './session.ts';

export interface DoctorOptions {
  cwd: string;
  project?: string;
}

interface Report {
  problems: string[];
  /** Packages to install, with their range. */
  install: string[];
  /** Whether the packages of package.json are not in node_modules. */
  outdated?: boolean;
}

/** Checks the packages and the setup of the apps. Returns false with problems. */
export async function doctor(options: DoctorOptions): Promise<boolean> {
  const workspace = await openWorkspace(options.cwd);
  const { cwd, tree, angular, manager } = workspace;
  const apps = options.project
    ? [findApp(workspace.apps, options.project)]
    : workspace.apps;
  welcome('Check Neural Angular', Boolean(process.stdout.isTTY));
  log.info(`Angular ${angular}${styleText('dim', ' · ')}${manager}`);

  const listed = listedPackages(cwd);
  const ids = PACKAGE_IDS.filter((id) => PACKAGES[id].name in listed);
  if (ids.length === 0) {
    outro(`No Neural Angular package is installed. Start with ${CLI} init.`);
    return true;
  }

  let count = 0;
  const install = new Set<string>();
  const fixes = new Set<string>();
  for (const id of ids) {
    const report = checkPackage(workspace, id, listed);
    const version = installed(PACKAGES[id].name, cwd)?.manifest.version;
    print([PACKAGES[id].label, version].filter(Boolean).join(' '), report);
    count += report.problems.length;
    for (const spec of report.install) install.add(spec);
    if (report.outdated) fixes.add(`${manager} install`);
  }
  if (install.size > 0)
    fixes.add(installCommand(manager, [...install], rootFlags(manager, cwd)));

  for (const app of apps) {
    const status = await inspectApp(tree, app.name);
    // With several apps, one of them may not need a package of the workspace.
    const relevant = ids.filter(
      (id) => workspace.apps.length === 1 || status[id].used,
    );
    const problems = relevant.flatMap((id) => checkSetup(id, status[id]));
    print(`${app.name}: styles and providers`, { problems });
    count += problems.length;

    const flag = workspace.apps.length > 1 ? ` --project ${app.name}` : '';
    const broken = relevant.filter((id) => needsSetup(status[id]));
    if (broken.includes('ui')) fixes.add(`${CLI} init${flag}`);
    const others = broken.filter((id) => id !== 'ui');
    if (others.length > 0) {
      fixes.add(`${CLI} add ${others.join(' ')}${flag}`);
    }
  }

  if (fixes.size > 0) {
    log.message(
      ['To fix it:', ...[...fixes].map((fix) => styleText('cyan', fix))].join(
        '\n',
      ),
    );
  }
  outro(
    count === 0
      ? 'Everything is set up.'
      : `${count} ${count === 1 ? 'problem' : 'problems'} found.`,
  );
  return count === 0;
}

/** Checks the installed version of a package, and what it needs. */
function checkPackage(
  { cwd, angular }: WorkspaceInfo,
  id: PackageId,
  listed: Record<string, string>,
): Report {
  const { name } = PACKAGES[id];
  const found = installed(name, cwd);
  if (!found) {
    return {
      problems: [`${name} is in package.json, but it is not installed.`],
      install: [],
      outdated: true,
    };
  }
  const report: Report = { problems: [], install: [] };
  const extras = EXTRA_PACKAGES[id] ?? {};
  for (const [peer, range] of Object.entries({
    ...requiredPeers(found.manifest),
    ...extras,
  })) {
    const version = (installed(peer, found.folder) ?? installed(peer, cwd))
      ?.manifest.version;
    if (!version) {
      report.problems.push(
        peer in extras
          ? `${peer} is missing. The app does not build without it.`
          : `${peer} is missing. It needs ${range}.`,
      );
    } else if (!(peer in extras) && !inRange(version, range)) {
      report.problems.push(`${peer} is ${version}, and it needs ${range}.`);
      // Another version of Angular is an update of the project, not an install.
      if (peer.startsWith('@angular/')) continue;
    } else if (peer.startsWith('@capacitor/') && !(peer in listed)) {
      report.problems.push(
        `${peer} is not in package.json, so Capacitor does not add it to the native project.`,
      );
    } else {
      continue;
    }
    report.install.push(installSpec(peer, range, angular));
  }
  return report;
}

function checkSetup(id: PackageId, status: PackageStatus): string[] {
  return [
    ...(status.brokenSass
      ? [
          `${status.brokenSass} imports ${PACKAGES[id].name}/styles in a way that Sass cannot read. Remove that import.`,
        ]
      : []),
    ...status.missingStyles.map((path) => `The app does not load ${path}.`),
    ...status.missingProviders.map(
      (provider) => `The app does not call ${provider}().`,
    ),
  ];
}

function needsSetup({ missingStyles, missingProviders }: PackageStatus) {
  return missingStyles.length > 0 || missingProviders.length > 0;
}

function print(title: string, { problems }: Pick<Report, 'problems'>): void {
  if (problems.length === 0) {
    log.success(title);
    return;
  }
  log.error(
    [
      title,
      ...problems.map((problem) => `${styleText('red', '✖')} ${problem}`),
    ].join('\n'),
  );
}
