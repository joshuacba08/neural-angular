import {
  designNeuralTheme,
  type ContrastCheck,
  type ThemeDesignInput,
} from '../../mcp/src/blueprint-theme.ts';
import { mix } from './color.ts';

const ACCENTS = ['primary', 'secondary'] as const;

/** What is hard to read with these colors, for a person. */
export function contrastProblems(input: ThemeDesignInput): string[] {
  const { colorScheme, checks } = designNeuralTheme(input);
  return checks
    .filter(({ passed }) => !passed)
    .map(({ pair, ratio, target }) =>
      pair.startsWith('Base surface')
        ? `The background does not fit a ${colorScheme} theme.`
        : `${pair.replace('--n-bg-base', 'the background').replace('--n-surface-1', 'the cards')}: the contrast is ${ratio}:1, and it needs ${target}:1.`,
    );
}

/** The closest accent colors that people can read, for the ones that they cannot. */
export function readableColors(
  input: ThemeDesignInput,
): Partial<Record<(typeof ACCENTS)[number], string>> {
  const { colorScheme, colors } = designNeuralTheme(input);
  const toward = colorScheme === 'dark' ? '#ffffff' : '#000000';
  const changes: Partial<Record<(typeof ACCENTS)[number], string>> = {};
  for (const accent of ACCENTS) {
    const color = colors[accent];
    const fails = (value: string) =>
      designNeuralTheme({ ...input, [accent]: value }).checks.some(
        (check) => !check.passed && isAbout(check, accent),
      );
    if (!color || !fails(color)) continue;
    for (let step = 1; step <= 20; step++) {
      const candidate = mix(color, toward, step / 20);
      if (!fails(candidate)) {
        changes[accent] = candidate;
        break;
      }
    }
  }
  return changes;
}

function isAbout({ pair }: ContrastCheck, accent: string): boolean {
  return pair.toLowerCase().includes(accent);
}
