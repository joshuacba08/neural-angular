import type { NFlowDimensions, NFlowRect } from './types.js';

/** Pixels of CSS in a millimeter. */
const MM = 96 / 25.4;

const PAPERS = {
  a3: { width: 297, height: 420 },
  a4: { width: 210, height: 297 },
  letter: { width: 215.9, height: 279.4 },
  legal: { width: 215.9, height: 355.6 },
} as const;

/** Name of a paper, or its size in millimeters. */
export type NFlowPaper = keyof typeof PAPERS | NFlowDimensions;

export interface NFlowPrintLayoutOptions {
  /** Default: `'a4'`. */
  paper?: NFlowPaper;
  /** By default, the one that makes the drawing larger. */
  orientation?: 'auto' | 'portrait' | 'landscape';
  /** White border of each sheet, in millimeters. Default: 10. */
  margin?: number;
  /**
   * Most sheets to use, or how many go across and down. The drawing takes as
   * much of them as it can. Default: 1.
   */
  sheets?: number | { readonly columns: number; readonly rows: number };
  /** Size of the drawing, where 1 is the size on the screen. It uses the sheets that it needs, and not `sheets`. */
  scale?: number;
  /** What two sheets have in common, in millimeters, to put them together. Default: 5. */
  overlap?: number;
}

export interface NFlowPrintSheet {
  /** From 0, from left to right and from top to bottom. */
  readonly column: number;
  readonly row: number;
  /** Part of the graph that is on it. */
  readonly area: NFlowRect;
}

/** How a graph goes on paper. The sizes are in pixels of CSS, 96 for each inch. */
export interface NFlowPrintLayout {
  readonly paper: NFlowDimensions;
  readonly margin: number;
  /** Size of the drawing, where 1 is the size on the screen. */
  readonly scale: number;
  readonly columns: number;
  readonly rows: number;
  readonly sheets: readonly NFlowPrintSheet[];
}

/** Most sheets of one print, so a mistake in the scale does not stop the page. */
const MAX_SHEETS = 200;

/** Divides an area of the graph into the sheets that print it. */
export function getPrintLayout(
  area: NFlowRect,
  options: NFlowPrintLayoutOptions = {},
): NFlowPrintLayout {
  const { paper = 'a4', orientation = 'auto', sheets = 1 } = options;
  const size = typeof paper === 'string' ? PAPERS[paper] : paper;
  const short = Math.min(size.width, size.height) * MM;
  const long = Math.max(size.width, size.height) * MM;
  const margin = Math.min((options.margin ?? 10) * MM, short / 3);
  const overlap = Math.min((options.overlap ?? 5) * MM, (short - margin * 2) / 2);
  const width = Math.max(1, area.width);
  const height = Math.max(1, area.height);

  const candidates: Omit<NFlowPrintLayout, 'sheets'>[] = [];
  for (const side of ['portrait', 'landscape'] as const) {
    if (orientation !== 'auto' && orientation !== side) continue;
    const page =
      side === 'portrait'
        ? { width: short, height: long }
        : { width: long, height: short };
    const inner = { width: page.width - margin * 2, height: page.height - margin * 2 };
    /** Length of several sheets, one after the other. */
    const total = (length: number, count: number) =>
      count * (length - overlap) + overlap;
    const needed = (length: number, drawing: number) =>
      // The sum can be a bit more than a whole number of sheets.
      Math.max(1, Math.ceil((drawing - overlap) / (length - overlap) - 1e-6));

    if (options.scale !== undefined && options.scale > 0) {
      const most = Math.sqrt(MAX_SHEETS);
      const scale = Math.min(
        options.scale,
        Math.max(
          total(inner.width, most) / width,
          total(inner.height, most) / height,
        ),
      );
      candidates.push({
        paper: page,
        margin,
        scale,
        columns: needed(inner.width, width * scale),
        rows: needed(inner.height, height * scale),
      });
      continue;
    }
    const grids =
      typeof sheets === 'number'
        ? getGrids(Math.min(MAX_SHEETS, Math.max(1, Math.floor(sheets) || 1)))
        : [[Math.max(1, sheets.columns), Math.max(1, sheets.rows)] as const];
    for (const [columns, rows] of grids) {
      const scale = Math.min(
        total(inner.width, columns) / width,
        total(inner.height, rows) / height,
        // One sheet does not make a small graph larger.
        columns * rows === 1 ? 1 : Infinity,
      );
      candidates.push({ paper: page, margin, scale, columns, rows });
    }
  }

  const count = (layout: { columns: number; rows: number }) =>
    layout.columns * layout.rows;
  const best = candidates.reduce((a, b) =>
    options.scale !== undefined
      ? count(b) < count(a)
        ? b
        : a
      : b.scale > a.scale * 1.001 ||
          (b.scale > a.scale * 0.999 && count(b) < count(a))
        ? b
        : a,
  );

  const { columns, rows, scale } = best;
  const sheet = {
    width: (best.paper.width - margin * 2) / scale,
    height: (best.paper.height - margin * 2) / scale,
  };
  const shared = overlap / scale;
  const stepX = sheet.width - shared;
  const stepY = sheet.height - shared;
  // The drawing goes in the middle of all the sheets.
  const x = area.x - (columns * stepX + shared - area.width) / 2;
  const y = area.y - (rows * stepY + shared - area.height) / 2;
  return {
    ...best,
    sheets: Array.from({ length: columns * rows }, (_, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      return {
        column,
        row,
        area: { x: x + column * stepX, y: y + row * stepY, ...sheet },
      };
    }),
  };
}

/** Ways to put up to `count` sheets in rows. */
function getGrids(count: number): (readonly [number, number])[] {
  return Array.from({ length: count }, (_, i) => [
    i + 1,
    Math.floor(count / (i + 1)),
  ]);
}
