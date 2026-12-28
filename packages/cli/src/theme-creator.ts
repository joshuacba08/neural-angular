import { log, select, text } from '@clack/prompts';
import {
  designNeuralTheme,
  parseHexColor,
  type ThemeColorScheme,
  type ThemeDesignInput,
} from '../../mcp/src/blueprint-theme.ts';
import { mix } from './color.ts';
import { contrastProblems, readableColors } from './contrast.ts';
import { answer } from './session.ts';
import { pickTheme, type PickerItem } from './theme-picker.ts';
import {
  checkThemeName,
  customTheme,
  previewOf,
  THEMES,
  type ThemeChoice,
} from './themes.ts';

/** Each color for a dark theme and for a light one. All of them are readable. */
export const PALETTE: Record<string, Record<ThemeColorScheme, string>> = {
  Blue: { dark: '#4285f4', light: '#1a5fd0' },
  Violet: { dark: '#a78bfa', light: '#6d28d9' },
  Pink: { dark: '#f472b6', light: '#be185d' },
  Red: { dark: '#f87171', light: '#b91c1c' },
  Orange: { dark: '#fb923c', light: '#c2410c' },
  Amber: { dark: '#fbbf24', light: '#b45309' },
  Green: { dark: '#34d399', light: '#047857' },
  Cyan: { dark: '#22d3ee', light: '#0e7490' },
};

const CREATE: PickerItem = {
  label: 'Create your own',
  hint: 'choose its colors',
  preview: previewOf(
    designNeuralTheme({ primary: '#f472b6', secondary: '#fbbf24' }),
  ),
};

/** Asks for a theme that exists, or creates one. */
export async function chooseTheme(): Promise<ThemeChoice> {
  const theme = answer<ThemeChoice | PickerItem>(
    await pickTheme('Theme', [...THEMES, CREATE]),
  );
  return theme === CREATE ? createTheme() : (theme as ThemeChoice);
}

/** Asks for each part of a theme. The sample shows it with every option. */
async function createTheme(): Promise<ThemeChoice> {
  const { colorScheme } = answer(
    await pickTheme(
      'Light or dark',
      (['dark', 'light'] as const).map((scheme) => ({
        label: scheme === 'dark' ? 'Dark' : 'Light',
        hint: scheme === 'dark' ? 'light text' : 'dark text',
        colorScheme: scheme,
        preview: previewOf(designNeuralTheme({ colorScheme: scheme })),
      })),
    ),
  );
  let input: ThemeDesignInput = { colorScheme };
  const palette = (except?: string) =>
    Object.entries(PALETTE)
      .map(([name, colors]) => [name, colors[colorScheme]] as const)
      .filter(([, color]) => color !== except);

  const primary = await pickColor(input, 'primary', 'Main color', palette());
  input = { ...input, primary };
  const secondary = await pickColor(
    input,
    'secondary',
    'Second color',
    palette(primary),
  );
  input = { ...input, secondary };
  const base = await pickColor(
    input,
    'base',
    'Background',
    colorScheme === 'dark'
      ? [
          ['Midnight', '#0a0a15'],
          ['Black', '#09090b'],
          ['With the main color', mix(primary, '#050507', 0.93)],
        ]
      : [
          ['Mist', '#f8f9fc'],
          ['White', '#ffffff'],
          ['With the main color', mix(primary, '#ffffff', 0.94)],
        ],
  );
  input = { ...input, base };
  input.radiusMd = answer<number>(
    await select({
      message: 'Corners',
      initialValue: 12,
      options: [
        { value: 4, label: 'Sharp', hint: '4px' },
        { value: 12, label: 'Soft', hint: '12px' },
        { value: 20, label: 'Round', hint: '20px' },
      ],
    }),
  );
  input = await checkContrast(input);
  const label = answer<string>(
    await text({
      message: 'Name of the theme',
      placeholder: 'Ocean Night',
      validate: (value = '') => checkThemeName(value),
    }),
  );
  return customTheme(label, input);
}

async function pickColor(
  input: ThemeDesignInput,
  key: 'primary' | 'secondary' | 'base',
  message: string,
  colors: readonly (readonly [string, string])[],
): Promise<string> {
  const { color } = answer(
    await pickTheme<PickerItem & { color?: string }>(message, [
      ...colors.map(([label, color]) => ({
        label,
        hint: color,
        color,
        preview: previewOf(designNeuralTheme({ ...input, [key]: color })),
      })),
      {
        label: 'Another color',
        hint: 'type it',
        preview: previewOf(designNeuralTheme(input)),
      },
    ]),
  );
  if (color) return color;
  const typed = answer<string>(
    await text({
      message: `${message}, in hexadecimal`,
      placeholder: '#7c3aed',
      validate: (value = '') =>
        parseHexColor(value) ? undefined : 'Write a color such as #7c3aed.',
    }),
  );
  return mix(typed, typed, 0);
}

/** Offers colors that are easier to read, if there are any. */
async function checkContrast(
  input: ThemeDesignInput,
): Promise<ThemeDesignInput> {
  const problems = contrastProblems(input);
  if (problems.length === 0) return input;
  log.warn(['Some text will be hard to read:', ...problems].join('\n'));
  const changes = readableColors(input);
  if (Object.keys(changes).length === 0) return input;
  const fix = answer<boolean>(
    await select({
      message: 'Change the colors?',
      options: [
        {
          value: true,
          label: 'Use the closest colors that people can read',
          hint: Object.values(changes).join(', '),
        },
        { value: false, label: 'Keep my colors' },
      ],
    }),
  );
  return fix ? { ...input, ...changes } : input;
}
