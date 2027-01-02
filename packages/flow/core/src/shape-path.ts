import type { NFlowPoint } from './types.js';

/** A path as absolute points: where it starts, and then lines and curves. */
type Command =
  | readonly ['M', number, number]
  | readonly ['L', number, number]
  | readonly ['C', number, number, number, number, number, number]
  | readonly ['Z'];

/** The point that pulled the last curve, which S and T reflect. */
interface Pull {
  readonly kind: 'C' | 'Q';
  readonly point: NFlowPoint;
}

/** Straight parts that stand for each curve when something crosses the outline. */
const CURVE_STEPS = 32;

const round = (n: number): number => Math.round(n * 1000) / 1000;

/** Numbers of each command of SVG. */
const ARGUMENTS: Readonly<Record<string, number>> = {
  M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0,
};

/** Reads the numbers of a command. The flags of an arc can go without a space. */
function readNumbers(text: string, isArc: boolean): number[] {
  const numbers: number[] = [];
  const pattern = /[\s,]*([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/iy;
  const flag = /[\s,]*([01])/y;
  let at = 0;
  for (;;) {
    const part = isArc && [3, 4].includes(numbers.length % 7) ? flag : pattern;
    part.lastIndex = at;
    const match = part.exec(text);
    if (!match) {
      return numbers;
    }
    numbers.push(Number(match[1]));
    at = part.lastIndex;
  }
}

/** Turns an arc of SVG into curves, which also keep their form when they stretch. */
function arcToCurves(
  from: NFlowPoint,
  [rx0, ry0, rotation, large, sweep, x, y]: readonly number[],
): Command[] {
  let rx = Math.abs(rx0);
  let ry = Math.abs(ry0);
  if (rx === 0 || ry === 0) {
    return [['L', x, y]];
  }
  if (from.x === x && from.y === y) {
    return [];
  }
  const phi = (rotation * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (from.x - x) / 2;
  const dy = (from.y - y) / 2;
  const px = cos * dx + sin * dy;
  const py = cos * dy - sin * dx;
  const grow = Math.sqrt((px / rx) ** 2 + (py / ry) ** 2);
  if (grow > 1) {
    rx *= grow;
    ry *= grow;
  }
  const a = (rx * py) ** 2 + (ry * px) ** 2;
  const scale =
    (large === sweep ? -1 : 1) *
    Math.sqrt(Math.max(0, ((rx * ry) ** 2 - a) / a));
  const qx = (scale * rx * py) / ry;
  const qy = (-scale * ry * px) / rx;
  const cx = cos * qx - sin * qy + (from.x + x) / 2;
  const cy = sin * qx + cos * qy + (from.y + y) / 2;
  const start = Math.atan2((py - qy) / ry, (px - qx) / rx);
  let turn = Math.atan2((-py - qy) / ry, (-px - qx) / rx) - start;
  if (sweep && turn < 0) turn += 2 * Math.PI;
  if (!sweep && turn > 0) turn -= 2 * Math.PI;

  const count = Math.max(1, Math.ceil(Math.abs(turn) / (Math.PI / 2) - 1e-9));
  const step = turn / count;
  const pull = (4 / 3) * Math.tan(step / 4);
  const place = (u: number, v: number): [number, number] => [
    cx + cos * rx * u - sin * ry * v,
    cy + sin * rx * u + cos * ry * v,
  ];
  return Array.from({ length: count }, (_, i): Command => {
    const t = start + i * step;
    const end = t + step;
    const c1 = place(Math.cos(t) - pull * Math.sin(t), Math.sin(t) + pull * Math.cos(t));
    const c2 = place(Math.cos(end) + pull * Math.sin(end), Math.sin(end) - pull * Math.cos(end));
    const to = i === count - 1 ? [x, y] : place(Math.cos(end), Math.sin(end));
    return ['C', ...c1, ...c2, to[0], to[1]];
  });
}

/** Reads any path of SVG. What it does not understand ends it, as in the browsers. */
function parsePath(path: string): Command[] {
  const commands: Command[] = [];
  let at: NFlowPoint = { x: 0, y: 0 };
  let first = at;
  let pull = null as Pull | null;

  for (const [, letter, text] of path.matchAll(/([MLHVCSQTAZ])([^MLHVCSQTAZ]*)/gi)) {
    const name = letter.toUpperCase();
    const size = ARGUMENTS[name];
    const isRelative = letter !== name;
    if (name === 'Z') {
      commands.push(['Z']);
      at = first;
      pull = null;
      continue;
    }
    const numbers = readNumbers(text, name === 'A');
    for (let i = 0; i + size <= numbers.length; i += size) {
      const from: NFlowPoint = at;
      const n = numbers.slice(i, i + size);
      const X = (value: number) => (isRelative ? from.x + value : value);
      const Y = (value: number) => (isRelative ? from.y + value : value);
      const mirror = (kind: 'C' | 'Q'): NFlowPoint =>
        pull?.kind === kind
          ? { x: 2 * from.x - pull.point.x, y: 2 * from.y - pull.point.y }
          : from;
      let nextPull: Pull | null = null;
      switch (name) {
        case 'H':
          at = { x: X(n[0]), y: from.y };
          commands.push(['L', at.x, at.y]);
          break;
        case 'V':
          at = { x: from.x, y: Y(n[0]) };
          commands.push(['L', at.x, at.y]);
          break;
        case 'C':
        case 'S': {
          const c1 = name === 'C' ? { x: X(n[0]), y: Y(n[1]) } : mirror('C');
          const c2 = { x: X(n[size - 4]), y: Y(n[size - 3]) };
          at = { x: X(n[size - 2]), y: Y(n[size - 1]) };
          commands.push(['C', c1.x, c1.y, c2.x, c2.y, at.x, at.y]);
          nextPull = { kind: 'C', point: c2 };
          break;
        }
        case 'Q':
        case 'T': {
          const c = name === 'Q' ? { x: X(n[0]), y: Y(n[1]) } : mirror('Q');
          at = { x: X(n[size - 2]), y: Y(n[size - 1]) };
          commands.push([
            'C',
            from.x + (2 / 3) * (c.x - from.x),
            from.y + (2 / 3) * (c.y - from.y),
            at.x + (2 / 3) * (c.x - at.x),
            at.y + (2 / 3) * (c.y - at.y),
            at.x,
            at.y,
          ]);
          nextPull = { kind: 'Q', point: c };
          break;
        }
        case 'A':
          at = { x: X(n[5]), y: Y(n[6]) };
          commands.push(
            ...arcToCurves(from, [...n.slice(0, 5), at.x, at.y]),
          );
          break;
        default: {
          at = { x: X(n[0]), y: Y(n[1]) };
          // More points after a move are lines.
          const isMove = name === 'M' && i === 0;
          if (isMove) first = at;
          commands.push([isMove ? 'M' : 'L', at.x, at.y]);
        }
      }
      pull = nextPull;
    }
  }
  return commands;
}

/** Stretches and moves a path of SVG. The result only has absolute M, L, C and Z. */
export function transformPath(
  path: string,
  scaleX: number,
  scaleY: number,
  x = 0,
  y = 0,
): string {
  return parsePath(path)
    .map(([name, ...numbers]) =>
      name +
      numbers
        .map((n, i) => round(i % 2 ? n * scaleY + y : n * scaleX + x))
        .join(' '),
    )
    .join('');
}

/** Returns the outline of a closed path as lists of points, one for each of its parts. */
export function getOutlinePoints(path: string): NFlowPoint[][] {
  const parts: NFlowPoint[][] = [];
  let part: NFlowPoint[] = [];
  for (const command of parsePath(path)) {
    if (command[0] === 'Z') {
      if (part.length > 0) part.push(part[0]);
      // Without a new move, what follows starts here.
      part = part.slice(0, 1);
      continue;
    }
    if (command[0] === 'M') {
      part = [{ x: command[1], y: command[2] }];
      parts.push(part);
      continue;
    }
    if (part.length === 1 && !parts.includes(part)) parts.push(part);
    if (command[0] === 'L') {
      part.push({ x: command[1], y: command[2] });
      continue;
    }
    const a = part[part.length - 1] ?? { x: 0, y: 0 };
    const [, x1, y1, x2, y2, x3, y3] = command;
    for (let i = 1; i <= CURVE_STEPS; i++) {
      const t = i / CURVE_STEPS;
      const u = 1 - t;
      part.push({
        x: u ** 3 * a.x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3,
        y: u ** 3 * a.y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3,
      });
    }
  }
  return parts;
}
