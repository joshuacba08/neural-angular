import { contrastRatio, parseHexColor } from '../../mcp/src/blueprint-theme.ts';

/** 24, 8, 4 or 1 bits. It follows NO_COLOR and FORCE_COLOR. */
const depth =
  process.stdout.isTTY || process.env['FORCE_COLOR']
    ? (process.stdout.getColorDepth?.() ?? 4)
    : 1;

/** Whether the terminal can show the colors of a theme. */
export const hasThemeColors = depth >= 8;

export function foreground(hex: string, text: string): string {
  return hasThemeColors ? `\x1b[38;${code(hex)}m${text}\x1b[39m` : text;
}

export function background(hex: string, text: string): string {
  return hasThemeColors ? `\x1b[48;${code(hex)}m${text}\x1b[49m` : text;
}

/** Black or white, the one that reads better on the color. */
export function inkOn(hex: string): string {
  const color = parseHexColor(hex)!;
  return contrastRatio([255, 255, 255], color) >=
    contrastRatio([15, 18, 36], color)
    ? '#ffffff'
    : '#0f1224';
}

/** A color between two others. With 0 it is the first one, and with 1 the second. */
export function mix(from: string, to: string, amount: number): string {
  const end = parseHexColor(to)!;
  const channels = parseHexColor(from)!.map((channel, index) =>
    Math.round(channel + (end[index] - channel) * amount)
      .toString(16)
      .padStart(2, '0'),
  );
  return `#${channels.join('')}`;
}

/** Colors each column of the text, from the first color to the last. */
export function gradient(text: string, stops: readonly string[]): string {
  const last = Math.max(1, text.length - 1);
  return [...text]
    .map((char, index) => {
      const position = (index / last) * (stops.length - 1);
      const from = Math.min(Math.floor(position), stops.length - 2);
      return foreground(
        mix(stops[from], stops[from + 1], position - from),
        char,
      );
    })
    .join('');
}

function code(hex: string): string {
  const [r, g, b] = parseHexColor(hex)!;
  if (depth >= 24) return `2;${r};${g};${b}`;
  // The 6x6x6 color cube of terminals with 256 colors.
  const [x, y, z] = [r, g, b].map((channel) => Math.round((channel / 255) * 5));
  return `5;${16 + 36 * x + 6 * y + z}`;
}
