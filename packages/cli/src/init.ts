import { chain } from '@angular-devkit/schematics';
import { log, select } from '@clack/prompts';
import {
  inspectApp,
  PACKAGES,
  setupUi,
  type AppInfo,
  type UiStyle,
} from '../../schematics/src/index.ts';
import { agentNote, chooseAgents, parseAgent, setupAgents } from './agents.ts';
import { angularRules, angularSchematics } from './angular.ts';
import { applyPlan } from './apply.ts';
import { example } from './examples.ts';
import { missingPackages, unsupportedAngular } from './packages.ts';
import {
  answer,
  chooseApp,
  CLI,
  openSession,
  welcome,
  type ChangeOptions,
} from './session.ts';
import { chooseTheme } from './theme-creator.ts';
import { findTheme } from './themes.ts';

export interface InitOptions extends ChangeOptions {
  style?: UiStyle;
  theme?: string;
  /** AI agents that get the rules and the MCP server. */
  agents?: readonly string[];
}

export async function init(options: InitOptions): Promise<void> {
  // Wrong options fail before the first question.
  const chosenTheme = options.theme ? findTheme(options.theme) : undefined;
  const chosenAgents = options.agents?.map(parseAgent);
  const session = await openSession(options);
  const { cwd, angular, ask, manager, nx } = session;
  const range = unsupportedAngular('ui', angular);
  if (range) {
    throw new Error(
      `${PACKAGES.ui.name} needs Angular ${range}, and this project has ${angular}.`,
    );
  }

  welcome('Set up Angular UI', session.interactive);
  const app = await chooseApp(session);
  const style = options.style ?? (ask ? await chooseStyle(app) : undefined);
  const { missingProviders } = (await inspectApp(session.tree, app.name)).ui;
  const themed = !missingProviders.includes('provideNeuralTheme');
  if (themed && !chosenTheme) {
    log.info(`The app keeps its theme. To change it, run ${CLI} theme.`);
  }
  const theme =
    chosenTheme ?? (ask && !themed ? await chooseTheme() : undefined);
  const agents = chosenAgents ?? (ask ? await chooseAgents(session.tree) : []);
  const rules = [setupUi({ project: app.name, style, theme })];
  if (agents.length > 0) {
    rules.push(
      setupAgents({
        agents,
        angular: await angularRules(angularSchematics()),
        checks: ['build', 'test'].map((target) =>
          nx ? `npx nx ${target} ${app.name}` : `${manager} run ${target}`,
        ),
      }),
    );
  }
  await applyPlan(session, {
    rule: chain(rules),
    packages: missingPackages(cwd, ['ui'], angular),
    subject: 'Angular UI is',
    next: [example('ui'), ...(agents.length > 0 ? [agentNote(agents)] : [])],
  });
}

async function chooseStyle(app: AppInfo): Promise<UiStyle | undefined> {
  const keeps = (style: string) =>
    app.style === style ? 'the app uses it now' : undefined;
  const style = answer<UiStyle | 'keep'>(
    await select<UiStyle | 'keep'>({
      message: 'Style language of the app',
      initialValue: ['css', 'scss'].includes(app.style)
        ? (app.style as UiStyle)
        : 'keep',
      options: [
        { value: 'scss', label: 'SCSS', hint: keeps('scss') },
        { value: 'css', label: 'CSS', hint: keeps('css') },
        ...(['css', 'scss'].includes(app.style)
          ? []
          : [{ value: 'keep' as const, label: `Keep ${app.style}` }]),
      ],
    }),
  );
  return style === 'keep' ? undefined : style;
}
