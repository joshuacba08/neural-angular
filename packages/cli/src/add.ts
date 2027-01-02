import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { styleText } from 'node:util';
import { multiselect } from '@clack/prompts';
import {
  addPackages,
  PACKAGES,
  type AppInfo,
  type PackageId,
} from '../../schematics/src/index.ts';
import { applyPlan } from './apply.ts';
import { BLOCKS } from './blocks.ts';
import { example } from './examples.ts';
import {
  listedPackages,
  missingPackages,
  unsupportedAngular,
} from './packages.ts';
import {
  answer,
  chooseApp,
  CLI,
  needsUi,
  openSession,
  welcome,
  type ChangeOptions,
  type Session,
} from './session.ts';

export type AddableId = Exclude<PackageId, 'ui'>;

/** The packages that the command adds, and what they are for. */
export const ADDABLE: Record<AddableId, string> = {
  charts: 'charts and dashboard cards',
  flow: 'node and workflow editors',
  editor: 'rich text and Markdown editing',
  scheduler: 'calendar of events',
  mobile: 'Android and iOS apps with Capacitor',
};
export const IDS = Object.keys(ADDABLE) as AddableId[];

export interface AddOptions extends ChangeOptions {
  packages: readonly string[];
}

export async function add(options: AddOptions): Promise<void> {
  // Wrong names fail before the first question.
  const named = [...new Set(options.packages.map(parseId))];
  const session = await openSession(options);
  if (named.length === 0 && !session.ask) {
    throw new Error(`Choose what to add: ${IDS.join(', ')}.`);
  }
  welcome('Add packages', session.interactive);
  const app = await chooseApp(session);
  const problems = await findProblems(session, app.name);
  const ids = named.length > 0 ? named : await chooseIds(session, problems);
  for (const id of ids) {
    if (problems[id]) throw new Error(problems[id]);
  }

  const labels = ids.map((id) => PACKAGES[id].label);
  await applyPlan(session, {
    rule: addPackages(app.name, ids),
    packages: missingPackages(session.cwd, ids, session.angular),
    subject: `${new Intl.ListFormat('en').format(labels)} ${ids.length > 1 ? 'are' : 'is'}`,
    next: [
      ...ids.map(example),
      ...(ids.some((id) => id !== 'mobile')
        ? [
            'Use them in a lazy route. In the first load, they can exceed the size limit of the Angular build.',
          ]
        : []),
      ...(ids.includes('mobile') ? [nativeSteps(session, app)] : []),
    ],
  });
}

/** Accepts charts, angular-charts and @neuralangular/angular-charts. */
export function parseId(name: string): AddableId {
  const id = name.replace(/^(@neuralangular\/)?(angular-)?/, '');
  if (id === 'ui') throw new Error(`To set up Angular UI, run ${CLI} init.`);
  if (BLOCKS.some(({ slug }) => slug === id)) {
    throw new Error(`${id} is a block. To add it, run ${CLI} block ${id}.`);
  }
  if (!(IDS as string[]).includes(id)) {
    throw new Error(
      `Unknown package "${name}". Use one of: ${IDS.join(', ')}.`,
    );
  }
  return id as AddableId;
}

/** Why each package cannot be added to this app, if it cannot. */
async function findProblems(
  session: Session,
  project: string,
): Promise<Partial<Record<AddableId, string>>> {
  const problems: Partial<Record<AddableId, string>> = {};
  problems.mobile = await needsUi(session, project, 'Angular Mobile needs');
  for (const id of IDS) {
    const range = unsupportedAngular(id, session.angular);
    if (range) {
      problems[id] =
        `${PACKAGES[id].name} needs Angular ${range}, and this project has ${session.angular}.`;
    }
  }
  return problems;
}

async function chooseIds(
  { cwd }: Session,
  problems: Partial<Record<AddableId, string>>,
): Promise<AddableId[]> {
  const listed = listedPackages(cwd);
  return answer<AddableId[]>(
    await multiselect<AddableId>({
      message: `What do you want to add? ${styleText('dim', 'Space to select, Enter to continue')}`,
      options: IDS.map((id) => ({
        value: id,
        label: PACKAGES[id].label.replace('Angular ', ''),
        hint:
          problems[id] ??
          ADDABLE[id] + (PACKAGES[id].name in listed ? ', installed' : ''),
        disabled: Boolean(problems[id]),
      })),
    }),
  );
}

/** Capacitor creates the native project, which this command does not touch. */
function nativeSteps({ cwd, manager }: Session, app: AppInfo): string {
  const configured = ['ts', 'js', 'json'].some((type) =>
    existsSync(join(cwd, `capacitor.config.${type}`)),
  );
  const install = manager === 'npm' ? 'npm install' : `${manager} add`;
  const steps = configured
    ? ['npx cap sync']
    : [
        `${install} -D @capacitor/cli`,
        `npx cap init --web-dir ${app.browserOutput}`,
        `${install} @capacitor/android`,
        'npx cap add android',
      ];
  return [
    configured ? 'Update the native project:' : 'Create the Android project:',
    ...steps.map((step) => styleText('cyan', step)),
  ].join('\n');
}
