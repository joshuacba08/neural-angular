import type {
  NFlowMarkerConfig,
  NFlowMarkerInput,
  NFlowMarkerType,
  NFlowPoint,
  NFlowStrokeDash,
} from './types.js';

/** Drawing of a marker. The line goes to the right and ends at the point 0, 0. */
export interface NFlowMarkerShape {
  /** SVG path, between -12 and 0 in X and between -7 and 7 in Y. */
  readonly path: string;
  /** `line` fills it with the color of the edge, and `background` with the one of the canvas. */
  readonly fill: 'line' | 'background' | 'none';
}

const ARROW = 'M-10,-5 L0,0 L-10,5';
const DIAMOND = 'M-11.5,0 L-5.75,-4.5 L0,0 L-5.75,4.5 Z';
const CIRCLE = 'M-9,0 A4.5,4.5 0 1 1 0,0 A4.5,4.5 0 1 1 -9,0 Z';

const MARKER_SHAPES: Readonly<Record<NFlowMarkerType, NFlowMarkerShape>> = {
  arrow: { path: ARROW, fill: 'none' },
  arrowclosed: { path: `${ARROW} Z`, fill: 'line' },
  triangle: { path: 'M-10.5,-6 L0,0 L-10.5,6 Z', fill: 'background' },
  diamond: { path: DIAMOND, fill: 'line' },
  diamondopen: { path: DIAMOND, fill: 'background' },
  circle: { path: CIRCLE, fill: 'line' },
  circleopen: { path: CIRCLE, fill: 'background' },
  square: { path: 'M-9,-4.5 L0,-4.5 L0,4.5 L-9,4.5 Z', fill: 'line' },
  bar: { path: 'M-4,-6 L-4,6', fill: 'none' },
  crowfoot: { path: 'M0,-6 L-10,0 L0,6', fill: 'none' },
  one: { path: 'M-4,-5 L-4,5 M-8,-5 L-8,5 M-8,0 L0,0', fill: 'none' },
  zeroorone: {
    path: 'M-3,-5 L-3,5 M-5.4,0 L0,0 M-11,0 A2.8,2.8 0 1 1 -5.4,0 A2.8,2.8 0 1 1 -11,0 Z',
    fill: 'background',
  },
  oneormany: { path: 'M0,-5.5 L-7,0 L0,5.5 M-7,0 L0,0 M-9.5,-5 L-9.5,5', fill: 'none' },
  zeroormany: {
    path: 'M0,-5.5 L-5.8,0 L0,5.5 M-5.8,0 L0,0 M-11,0 A2.6,2.6 0 1 1 -5.8,0 A2.6,2.6 0 1 1 -11,0 Z',
    fill: 'background',
  },
};

/** They have two drawings in the same room, so they are bigger. */
const DOUBLE = new Set<NFlowMarkerType>(['one', 'zeroorone', 'oneormany', 'zeroormany']);

/** Returns the drawing of a marker, for SVG or for a canvas. */
export function getMarkerShape(type: NFlowMarkerType): NFlowMarkerShape {
  return MARKER_SHAPES[type] ?? MARKER_SHAPES.arrow;
}

/** Returns a marker with all its fields, or `null` if there is none. */
export function resolveMarker(
  input: NFlowMarkerInput | undefined,
  color: string,
): Required<NFlowMarkerConfig> | null {
  if (!input || input === 'none') {
    return null;
  }
  const marker = typeof input === 'string' ? { type: input } : input;
  const size = DOUBLE.has(marker.type) ? 20 : 14;
  return {
    type: marker.type,
    color: marker.color ?? color,
    width: marker.width ?? size,
    height: marker.height ?? size,
    strokeWidth: marker.strokeWidth ?? (size > 14 ? 1.25 : 1.75),
  };
}

/** Where the text next to an end of an edge goes. */
export interface NFlowEndLabelPlace {
  /** Corner of the text that touches the point `x`, `y`. */
  readonly alignX: 'left' | 'right';
  readonly alignY: 'top' | 'bottom';
  readonly x: number;
  readonly y: number;
}

/**
 * Returns the place of a text next to an end of an edge: above the line if it
 * leaves to a side, and on its right if it goes up or down.
 *
 * @param away Unit vector from the end to the rest of the line.
 */
export function getEndLabelPlace(
  end: NFlowPoint,
  away: NFlowPoint,
  hasMarker = false,
): NFlowEndLabelPlace {
  const gap = hasMarker ? 20 : 12;
  return Math.abs(away.x) >= Math.abs(away.y)
    ? {
        x: end.x + Math.sign(away.x) * gap,
        y: end.y - 5,
        alignX: away.x > 0 ? 'left' : 'right',
        alignY: 'bottom',
      }
    : {
        x: end.x + 8,
        y: end.y + Math.sign(away.y) * gap,
        alignX: 'left',
        alignY: away.y > 0 ? 'top' : 'bottom',
      };
}

/** Returns the lengths of the dashes of a stroke. A solid one has none. */
export function getDashArray(
  dash: NFlowStrokeDash | undefined,
  strokeWidth = 2,
): readonly number[] {
  const width = Math.max(1, strokeWidth);
  switch (dash) {
    case undefined:
    case 'solid':
      return [];
    case 'dashed':
      return [width * 4, width * 3];
    case 'dotted':
      // The round ends of a very short line make a dot.
      return [0.1, width * 2.5];
    case 'dashdot':
      return [width * 4, width * 2.5, 0.1, width * 2.5];
    default:
      return dash.every((n) => Number.isFinite(n) && n >= 0) &&
        dash.some((n) => n > 0)
        ? dash
        : [];
  }
}
