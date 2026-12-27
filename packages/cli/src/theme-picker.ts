import { styleText } from 'node:util';
import { isCancel, SelectPrompt, settings } from '@clack/core';
import {
  S_BAR,
  S_BAR_END,
  S_RADIO_ACTIVE,
  S_RADIO_INACTIVE,
  select,
  symbol,
} from '@clack/prompts';
import { background, foreground, hasThemeColors, inkOn } from './color.ts';

const CARD_WIDTH = 44;

/** Colors that the picker shows. */
export interface Preview {
  primary: string;
  secondary: string;
  base: string;
  surface: string;
}

export interface PickerItem {
  label: string;
  hint: string;
  preview: Preview;
}

/** A select that shows the colors of each theme, and a sample of the current one. */
export async function pickTheme<Item extends PickerItem>(
  message: string,
  themes: readonly Item[],
): Promise<Item | symbol> {
  const accessible =
    settings.accessible ??
    !['', '0', 'false'].includes(process.env['ACCESSIBLE'] ?? '');
  if (accessible || !hasThemeColors) {
    const index = await select({
      message,
      options: themes.map(({ label, hint }, value) => ({ value, label, hint })),
    });
    return isCancel(index) ? index : themes[index];
  }

  const width = Math.max(...themes.map(({ label }) => label.length));
  const bar = (color: 'cyan' | 'gray') => styleText(color, S_BAR);
  const prompt = new SelectPrompt({
    options: themes.map((theme) => ({ value: theme })),
    render() {
      const title = `${bar('gray')}\n${symbol(this.state)}  ${message}\n`;
      const current = themes[this.cursor];
      if (this.state === 'submit') {
        return `${title}${bar('gray')}  ${styleText('dim', current.label)}`;
      }
      if (this.state === 'cancel') {
        return `${title}${bar('gray')}  ${styleText(['strikethrough', 'dim'], current.label)}\n${bar('gray')}`;
      }
      const options = themes.map((theme, index) => {
        const active = index === this.cursor;
        const label = theme.label.padEnd(width);
        return [
          active
            ? styleText('green', S_RADIO_ACTIVE)
            : styleText('dim', S_RADIO_INACTIVE),
          active ? label : styleText('dim', label),
          ` ${swatches(theme)} `,
          styleText('dim', theme.hint),
        ].join(' ');
      });
      return (
        title +
        [...options, '', ...sample(current)]
          .map((line) => `${bar('cyan')}  ${line}`)
          .join('\n') +
        `\n${styleText('cyan', S_BAR_END)}  ${styleText('dim', '↑/↓ to move, Enter to choose')}\n`
      );
    },
  });
  return (await prompt.prompt()) as Item | symbol;
}

function swatches({ preview }: PickerItem): string {
  return [preview.primary, preview.secondary, preview.surface]
    .map((color) => foreground(color, '██'))
    .join(' ');
}

/** A small card with the background, a surface and two buttons of the theme. */
function sample({ label, preview }: PickerItem): string[] {
  const { primary, secondary, base, surface } = preview;
  const ink = inkOn(base);
  const button = (color: string, text: string) =>
    background(color, foreground(inkOn(color), ` ${text} `));
  const line = (content: string, length: number) =>
    background(base, `  ${content}`) +
    background(base, ' '.repeat(CARD_WIDTH - length - 2));
  const panel = CARD_WIDTH - 4;
  return [
    line('', 0),
    line(foreground(ink, label), label.length),
    line(
      background(surface, foreground(ink, '  Buttons and cards'.padEnd(panel))),
      panel,
    ),
    line(
      background(surface, '  ') +
        button(primary, 'Primary') +
        background(surface, '  ') +
        button(secondary, 'Secondary') +
        background(surface, ' '.repeat(panel - 24)),
      panel,
    ),
    line('', 0),
  ];
}
