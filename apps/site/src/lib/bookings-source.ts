import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(process.cwd(), 'bookings-app');
const marker = /^\s*(?:\/\/|<!--)\s*#(?:end)?region\b/;

/**
 * Reads the study app so the guides show code that the site build compiles.
 * An unknown file or region stops the build instead of rendering an empty block.
 */
export function bookingsSource(file: string, region?: string): string {
  const lines = readFileSync(resolve(root, file), 'utf8').split(/\r?\n/);
  const body = region ? cut(lines, file, region) : lines;
  return dedent(body.filter((line) => !marker.test(line)));
}

function cut(lines: string[], file: string, region: string): string[] {
  const start = lines.findIndex((line) =>
    new RegExp(`#region ${region}(?:\\s|$)`).test(line),
  );
  if (start < 0) throw new Error(`No region "${region}" in ${file}`);

  let depth = 0;
  for (let i = start; i < lines.length; i++) {
    if (lines[i].includes('#region')) depth++;
    if (lines[i].includes('#endregion') && --depth === 0) {
      return lines.slice(start, i);
    }
  }
  throw new Error(`Region "${region}" in ${file} is not closed`);
}

function dedent(lines: string[]): string {
  const indents = lines
    .filter((line) => line.trim())
    .map((line) => line.length - line.trimStart().length);
  const indent = Math.min(...indents);
  return lines
    .map((line) => line.slice(indent))
    .join('\n')
    .trim();
}

const workspace = JSON.parse(
  readFileSync(resolve(process.cwd(), '../../package.json'), 'utf8'),
) as { dependencies: Record<string, string> };

/** The Angular version the study app is compiled with. */
export const angularVersion = workspace.dependencies['@angular/core'].replace(
  /^[^\d]*/,
  '',
);
