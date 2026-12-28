import { log } from '@clack/prompts';
import { setTheme } from '../../schematics/src/index.ts';
import type { ThemeDesignInput } from '../../mcp/src/blueprint-theme.ts';
import { applyPlan } from './apply.ts';
import { contrastProblems, readableColors } from './contrast.ts';
import {
  chooseApp,
  needsUi,
  openSession,
  welcome,
  type ChangeOptions,
} from './session.ts';
import { chooseTheme } from './theme-creator.ts';
import { customTheme, findTheme, THEMES, type ThemeChoice } from './themes.ts';

export interface ThemeOptions extends ChangeOptions {
  /** A theme that exists. With colors, the new theme starts from it. */
  theme?: string;
  name?: string;
  design: Pick<
    ThemeDesignInput,
    'colorScheme' | 'primary' | 'secondary' | 'base' | 'radiusMd'
  >;
}

export async function theme(options: ThemeOptions): Promise<void> {
  // Wrong options fail before the first question.
  const chosen = fromOptions(options);
  const session = await openSession(options);
  if (!chosen && !session.ask) {
    throw new Error(
      `Choose a theme (${THEMES.map(({ name }) => name).join(', ')}), or create one with --primary.`,
    );
  }
  welcome('Change the theme', session.interactive);
  const app = await chooseApp(session);
  const problem = await needsUi(session, app.name, 'The theme needs');
  if (problem) throw new Error(problem);

  if (chosen) warnAboutContrast(chosen);
  const result = chosen ?? (await chooseTheme());
  await applyPlan(session, {
    rule: setTheme(app.name, result),
    packages: [],
    subject: `The theme ${result.label} is`,
    next: result.custom
      ? [
          `Its colors are in ${result.name}.theme.ts. Change them when you want.`,
        ]
      : [],
  });
}

function fromOptions({
  theme: start,
  name,
  design,
}: ThemeOptions): ThemeChoice | undefined {
  const found = start ? findTheme(start) : undefined;
  const custom =
    name !== undefined ||
    Object.values(design).some((value) => value !== undefined);
  if (!custom) return found;
  return customTheme(name ?? 'Custom', {
    ...(found?.custom
      ? { ...found.custom.colors, radiusMd: found.custom.radiusMd }
      : {}),
    ...Object.fromEntries(
      Object.entries(design).filter(([, value]) => value !== undefined),
    ),
    colorScheme: design.colorScheme ?? found?.colorScheme ?? 'dark',
  });
}

function warnAboutContrast({ colorScheme, custom }: ThemeChoice): void {
  if (!custom) return;
  const input = { ...custom.colors, colorScheme };
  const problems = contrastProblems(input);
  if (problems.length === 0) return;
  log.warn(
    [
      'Some text will be hard to read:',
      ...problems,
      ...Object.entries(readableColors(input)).map(
        ([accent, color]) => `Try --${accent} "${color}".`,
      ),
    ].join('\n'),
  );
}
