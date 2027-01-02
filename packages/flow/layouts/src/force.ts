import type {
  NFlowLayout,
  NFlowLayoutNode,
  NFlowPoint,
} from '@neuralangular/angular-flow/core';

import { radialLayout } from './radial.js';

/** Time in milliseconds that it works before the browser can do something else. */
const SLICE = 12;

/**
 * The connections pull and the nodes push each other, so what is related ends
 * up together. It works in short steps, so the page does not stop, and the same
 * graph always gives the same drawing. The pinned nodes stay in their place.
 */
export const forceLayout: NFlowLayout = async (graph, options, signal) => {
  const { nodes } = graph;
  const count = nodes.length;
  const { nodeSep = 32, rankSep = 80 } = options;
  const steps = options.iterations ?? (count > 1000 ? 150 : 300);

  // It starts from a drawing with few crossings.
  const start = await radialLayout(graph, {}, signal);
  const bodies = nodes.map((node) => toBody(node, start.positions.get(node.id)!));
  joinPinned(bodies);
  const index = new Map(nodes.map((node, i) => [node.id, i]));
  const links = graph.edges.flatMap(({ source, target }) => {
    const [a, b] = [bodies[index.get(source) ?? -1], bodies[index.get(target) ?? -1]];
    return a && b && a !== b ? [{ a, b }] : [];
  });
  for (const { a, b } of links) {
    a.links++;
    b.links++;
  }
  const reach =
    bodies.reduce((sum, { width, height }) => sum + Math.hypot(width, height), 0) / count +
    rankSep;

  const gravity = 0.02 * Math.min(1, 7 / Math.sqrt(count));

  let sliceStart = performance.now();
  for (let step = 0; step < steps; step++) {
    const heat = (1 - step / steps) ** 2;
    for (const { a, b } of links) {
      const x = b.x + b.vx - a.x - a.vx || 0.01;
      const y = b.y + b.vy - a.y - a.vy || 0.01;
      const distance = Math.hypot(x, y);
      const rest = (getRadius(a, x, y) + getRadius(b, x, y)) + rankSep;
      const pull = (((distance - rest) / distance) * heat) / Math.min(a.links, b.links);
      // The one with fewer connections moves more.
      const share = a.links / (a.links + b.links);
      b.vx -= x * pull * share;
      b.vy -= y * pull * share;
      a.vx += x * pull * (1 - share);
      a.vy += y * pull * (1 - share);
    }
    push(bodies, reach * reach * 1.5 * heat);
    for (const body of bodies) {
      // Separate parts of the graph do not go away.
      body.vx -= body.x * gravity * heat;
      body.vy -= body.y * gravity * 1.5 * heat;
      if (!body.pinned) {
        body.x += body.vx *= 0.6;
        body.y += body.vy *= 0.6;
      } else {
        body.vx = body.vy = 0;
      }
    }
    if (step > steps * 0.7) {
      spread(bodies, nodeSep);
      separate(bodies, nodeSep);
    }
    if (performance.now() - sliceStart > SLICE) {
      await pause();
      signal.throwIfAborted();
      sliceStart = performance.now();
    }
  }
  for (let i = 1; i <= 200 && separate(bodies, nodeSep); i++) {
    // It is still tight somewhere, so the whole drawing opens.
    if (i % 20 === 0 && !bodies.some((body) => body.pinned)) {
      scaleAll(bodies, 1.08);
    }
    if (performance.now() - sliceStart > SLICE) {
      await pause();
      signal.throwIfAborted();
      sliceStart = performance.now();
    }
  }
  return {
    positions: new Map(
      bodies.map(({ id, x, y, width, height }) => [
        id,
        { x: x + bodies[0].originX - width / 2, y: y + bodies[0].originY - height / 2 },
      ]),
    ),
    floating: true,
  };
};

/** A node with its center, from the middle of the drawing. */
interface Body {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly pinned: boolean;
  /** Center of the node on the canvas. */
  readonly home: NFlowPoint;
  originX: number;
  originY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  links: number;
}

function toBody(node: NFlowLayoutNode, { x, y }: NFlowPoint): Body {
  const { id, width, height, position, pinned = false } = node;
  return {
    id,
    width,
    height,
    pinned,
    home: { x: position.x + width / 2, y: position.y + height / 2 },
    originX: 0,
    originY: 0,
    x: x + width / 2,
    y: y + height / 2,
    vx: 0,
    vy: 0,
    links: 0,
  };
}

/** Centers the drawing, and puts the pinned nodes where they are on the canvas. */
function joinPinned(bodies: readonly Body[]): void {
  const pinned = bodies.filter((body) => body.pinned);
  const mean = (list: readonly Body[], of: (body: Body) => number) =>
    list.length === 0 ? 0 : list.reduce((sum, body) => sum + of(body), 0) / list.length;
  const origin = { x: mean(pinned, (b) => b.home.x), y: mean(pinned, (b) => b.home.y) };
  const middle = { x: mean(bodies, (b) => b.x), y: mean(bodies, (b) => b.y) };
  for (const body of bodies) {
    body.originX = origin.x;
    body.originY = origin.y;
    body.x = body.pinned ? body.home.x - origin.x : body.x - middle.x;
    body.y = body.pinned ? body.home.y - origin.y : body.y - middle.y;
  }
}

/** Distance from the center of a node to its border in a direction. */
function getRadius({ width, height }: Body, x: number, y: number): number {
  const distance = Math.hypot(x, y);
  return Math.min(
    (width / 2) * (distance / Math.abs(x)),
    (height / 2) * (distance / Math.abs(y)),
  );
}

/** Part of the drawing, with all that it has as if it were in one point. */
interface Cell {
  mass: number;
  sumX: number;
  sumY: number;
  body: Body | null;
  parts: Cell[] | null;
}

const newCell = (): Cell => ({ mass: 0, sumX: 0, sumY: 0, body: null, parts: null });

/**
 * Pushes the nodes away from each other. What is far counts as a group, so it
 * does not compare each node with all the others (Barnes and Hut).
 */
function push(bodies: readonly Body[], strength: number): void {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { x, y } of bodies) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  const size = Math.max(right - left, bottom - top, 1);
  const root = newCell();
  for (const body of bodies) {
    let cell = root;
    let [x, y, half] = [left, top, size / 2];
    for (let depth = 0; ; depth++) {
      cell.mass++;
      cell.sumX += body.x;
      cell.sumY += body.y;
      if (!cell.parts) {
        if (cell.mass === 1) {
          cell.body = body;
          break;
        }
        // Nodes in the same point stay together.
        if (depth > 24) {
          break;
        }
        const other = cell.body!;
        cell.body = null;
        cell.parts = [newCell(), newCell(), newCell(), newCell()];
        const part = cell.parts[(other.x >= x + half ? 1 : 0) + (other.y >= y + half ? 2 : 0)];
        part.mass = 1;
        part.sumX = other.x;
        part.sumY = other.y;
        part.body = other;
      }
      const [isRight, isLow]: [boolean, boolean] = [body.x >= x + half, body.y >= y + half];
      x += isRight ? half : 0;
      y += isLow ? half : 0;
      half /= 2;
      cell = cell.parts[(isRight ? 1 : 0) + (isLow ? 2 : 0)];
    }
  }
  const stack: { cell: Cell; size: number }[] = [];
  bodies.forEach((body, i) => {
    stack.push({ cell: root, size });
    while (stack.length > 0) {
      const { cell, size: width } = stack.pop()!;
      if (cell.mass === 0 || cell.body === body) {
        continue;
      }
      let x = body.x - cell.sumX / cell.mass;
      let y = body.y - cell.sumY / cell.mass;
      let square = x * x + y * y;
      if (cell.parts && width * width > square * 0.8) {
        for (const part of cell.parts) {
          stack.push({ cell: part, size: width / 2 });
        }
        continue;
      }
      if (square < 1) {
        // Two nodes in the same point need a direction, and it is always the same one.
        x = Math.cos(i);
        y = Math.sin(i);
        square = 1;
      }
      const force = (strength * cell.mass) / Math.max(square, 400);
      body.vx += (x / Math.sqrt(square)) * force;
      body.vy += (y / Math.sqrt(square)) * force;
    }
  });
}

/** Opens the drawing if the nodes do not have enough room in it. */
function spread(bodies: readonly Body[], gap: number): void {
  if (bodies.some((body) => body.pinned)) {
    return;
  }
  let [left, top, right, bottom, needed] = [Infinity, Infinity, -Infinity, -Infinity, 0];
  for (const { x, y, width, height } of bodies) {
    left = Math.min(left, x - width / 2);
    top = Math.min(top, y - height / 2);
    right = Math.max(right, x + width / 2);
    bottom = Math.max(bottom, y + height / 2);
    needed += (width + gap) * (height + gap);
  }
  const ratio = (needed * 2) / ((right - left) * (bottom - top));
  if (ratio > 1) {
    scaleAll(bodies, Math.min(1.1, Math.sqrt(ratio)));
  }
}

function scaleAll(bodies: readonly Body[], scale: number): void {
  for (const body of bodies) {
    body.x *= scale;
    body.y *= scale;
  }
}

/** Moves the nodes that are one over another. Returns whether there were any. */
function separate(bodies: readonly Body[], gap: number): boolean {
  const size = Math.max(...bodies.map(({ width, height }) => Math.max(width, height))) + gap;
  const cells = new Map<string, Body[]>();
  let hasOverlap = false;
  for (const body of bodies) {
    const [column, row] = [Math.floor(body.x / size), Math.floor(body.y / size)];
    for (let c = column - 1; c <= column + 1; c++) {
      for (let r = row - 1; r <= row + 1; r++) {
        for (const other of cells.get(`${c},${r}`) ?? []) {
          const x = body.x - other.x;
          const y = body.y - other.y;
          const overX = (body.width + other.width) / 2 + gap - Math.abs(x);
          const overY = (body.height + other.height) / 2 + gap - Math.abs(y);
          if (overX <= 0.5 || overY <= 0.5 || (body.pinned && other.pinned)) {
            continue;
          }
          hasOverlap = true;
          const share = body.pinned ? 0 : other.pinned ? 1 : 0.5;
          // It moves them along the line between them, and not always up and down.
          if (overX * (body.height + other.height) < overY * (body.width + other.width)) {
            const move = x < 0 ? -overX : overX;
            body.x += move * share;
            other.x -= move * (1 - share);
          } else {
            const move = y < 0 ? -overY : overY;
            body.y += move * share;
            other.y -= move * (1 - share);
          }
        }
      }
    }
    const key = `${Math.floor(body.x / size)},${Math.floor(body.y / size)}`;
    const list = cells.get(key);
    if (list) {
      list.push(body);
    } else {
      cells.set(key, [body]);
    }
  }
  return hasOverlap;
}

/** Lets the browser paint and answer to people. */
function pause(): Promise<void> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });
}
