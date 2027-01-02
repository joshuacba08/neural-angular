import { getDashArray } from './edge-style.js';
import { getOutlinePoints, transformPath } from './shape-path.js';
import type {
  NFlowBuiltInShape,
  NFlowDimensions,
  NFlowNode,
  NFlowPoint,
  NFlowPosition,
  NFlowRect,
  NFlowShapeDefinition,
  NFlowShapePort,
} from './types.js';
import { getNodeDimensions } from './viewport.js';

const DEFAULT_COLOR = '#659bff';

type Sizes = Readonly<Record<'w' | 'h' | 'm', number>>;
const shape = <Name extends NFlowBuiltInShape>(
  name: Name,
  size: readonly [number, number],
  path: (sizes: Sizes) => string,
  rest: Partial<NFlowShapeDefinition> & { lines?: (sizes: Sizes) => string } = {},
): NFlowShapeDefinition & { name: Name } => {
  const { lines, ...definition } = rest;
  const draw =
    (f: (sizes: Sizes) => string) =>
    ({ width: w, height: h }: NFlowDimensions) =>
      f({ w, h, m: Math.min(w, h) });
  return {
    name,
    size: { width: size[0], height: size[1] },
    path: draw(path),
    ...(lines ? { details: draw(lines) } : {}),
    ...definition,
  } as NFlowShapeDefinition & { name: Name };
};

const rounded = (w: number, h: number, r: number): string =>
  `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;

/** Shapes that every flow has, in the order of the palette. */
export const N_FLOW_SHAPES: readonly (NFlowShapeDefinition & {
  name: NFlowBuiltInShape;
})[] = [
  shape('rectangle', [160, 80], ({ w, h }) => `M0 0H${w}V${h}H0Z`),
  shape('rounded', [160, 80], ({ w, h, m }) => rounded(w, h, Math.min(14, m / 2))),
  shape('pill', [160, 64], ({ w, h, m }) => rounded(w, h, m / 2)),
  shape('circle', [110, 110], ({ w, h, m }) => {
    const r = m / 2;
    return `M${w / 2 - r} ${h / 2}a${r} ${r} 0 1 1 ${m} 0a${r} ${r} 0 1 1 ${-m} 0Z`;
  }),
  shape('ellipse', [160, 90], ({ w, h }) =>
    `M0 ${h / 2}A${w / 2} ${h / 2} 0 1 1 ${w} ${h / 2}A${w / 2} ${h / 2} 0 1 1 0 ${h / 2}Z`,
  ),
  shape('diamond', [150, 110], ({ w, h }) =>
    `M${w / 2} 0L${w} ${h / 2}L${w / 2} ${h}L0 ${h / 2}Z`,
  ),
  shape('hexagon', [160, 90], ({ w, h }) =>
    `M${w / 4} 0H${w * 0.75}L${w} ${h / 2}L${w * 0.75} ${h}H${w / 4}L0 ${h / 2}Z`,
  ),
  shape('octagon', [110, 110], ({ w, h, m }) => {
    const c = m * 0.29;
    return `M${c} 0H${w - c}L${w} ${c}V${h - c}L${w - c} ${h}H${c}L0 ${h - c}V${c}Z`;
  }),
  shape('triangle', [130, 110], ({ w, h }) => `M${w / 2} 0L${w} ${h}H0Z`, {
    textCenter: 0.68,
  }),
  shape('parallelogram', [170, 80], ({ w, h, m }) => {
    const c = m * 0.3;
    return `M${c} 0H${w}L${w - c} ${h}H0Z`;
  }),
  shape('trapezoid', [170, 80], ({ w, h, m }) => {
    const c = m * 0.35;
    return `M${c} 0H${w - c}L${w} ${h}H0Z`;
  }),
  shape('subroutine', [170, 80], ({ w, h }) => `M0 0H${w}V${h}H0Z`, {
    lines: ({ w, h }) => `M12 0V${h}M${w - 12} 0V${h}`,
  }),
  shape(
    'cylinder',
    [120, 120],
    ({ w, h }) => {
      const e = Math.min(16, h / 5);
      return `M0 ${e}A${w / 2} ${e} 0 0 1 ${w} ${e}V${h - e}A${w / 2} ${e} 0 0 1 0 ${h - e}Z`;
    },
    {
      textCenter: 0.57,
      lines: ({ w, h }) => {
        const e = Math.min(16, h / 5);
        return `M0 ${e}A${w / 2} ${e} 0 0 0 ${w} ${e}`;
      },
    },
  ),
  shape(
    'document',
    [150, 100],
    ({ w, h }) => {
      const e = Math.min(14, h / 6);
      return `M0 0H${w}V${h - e}C${w * 0.75} ${h - 3 * e} ${w * 0.25} ${h + e} 0 ${h - e}Z`;
    },
    { textCenter: 0.44 },
  ),
  shape(
    'note',
    [150, 100],
    ({ w, h, m }) => {
      const c = Math.min(20, m / 3);
      return `M0 0H${w - c}L${w} ${c}V${h}H0Z`;
    },
    {
      lines: ({ w, m }) => {
        const c = Math.min(20, m / 3);
        return `M${w - c} 0V${c}H${w}`;
      },
    },
  ),
  shape('cloud', [170, 110], ({ w, h }) =>
    transformPath(
      'M25 88C9 88 0 78 0 66C0 55 8 46 19 44C18 24 32 10 49 10C61 10 71 16 76 27C90 26 100 38 100 54C100 74 89 88 74 88Z',
      w / 100,
      h / 78,
      0,
      (-10 * h) / 78,
    ),
    { textCenter: 0.58 },
  ),
];

/** What `getShapeGeometry` returns. */
export interface NFlowShapeGeometry {
  /** Name of the shape. It is `rectangle` if the one of the node does not exist. */
  readonly shape: string;
  /** Outline of the shape, from the top left corner of the node. */
  readonly path: string;
  /** Lines inside the outline, without a fill. */
  readonly details: string;
  readonly color: string;
  /** Color inside the outline, or `null` for the one of the theme. */
  readonly fill: string | null;
  /** Color of the text that can be read on `fill`, or `null` for the one of the theme. */
  readonly textColor: string | null;
  readonly strokeWidth: number;
  /** Lengths of the dashes and the gaps. It is empty in a solid line. */
  readonly dashes: readonly number[];
  /** Middle of the text, from the top of the node. */
  readonly textY: number;
  /** Side where the text is out of the shape, or `null` if it is inside. */
  readonly textSide: 'top' | 'bottom' | null;
  /** Centers of the handles, on the outline. */
  readonly anchors: readonly NFlowShapeAnchor[];
}

export interface NFlowShapeAnchor extends NFlowShapePort, NFlowPoint {
  readonly position: NFlowPosition;
}

const isColor = (color: string | undefined): color is string =>
  !!color && /^#[0-9a-f]{6}$/i.test(color);

/** Black or white, the one with more contrast on a color. */
function getTextColor(fill: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(fill.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000000' : '#ffffff';
}

/** Returns the definition of a shape, or the one of the rectangle if there is none. */
export function getShapeDefinition(
  name: string | undefined,
  shapes: readonly NFlowShapeDefinition[] = [],
): NFlowShapeDefinition {
  return (
    shapes.find((item) => item.name === name) ??
    N_FLOW_SHAPES.find((item) => item.name === name) ??
    N_FLOW_SHAPES[0]
  );
}

/** Drawings of each shape by size. Most of the nodes of a graph have a few sizes. */
const drawings = new WeakMap<
  NFlowShapeDefinition,
  Map<string, { readonly path: string; readonly details: string }>
>();

/** Returns the drawing of a shape for a size. */
export function getShapePath(
  definition: NFlowShapeDefinition,
  size: NFlowDimensions,
): { readonly path: string; readonly details: string } {
  let known = drawings.get(definition);
  if (!known || known.size > 500) {
    drawings.set(definition, (known = new Map()));
  }
  const key = `${size.width} ${size.height}`;
  let drawing = known.get(key);
  if (!drawing) {
    known.set(key, (drawing = drawShape(definition, size)));
  }
  return drawing;
}

function drawShape(
  definition: NFlowShapeDefinition,
  size: NFlowDimensions,
): { path: string; details: string } {
  const { path, details = '', viewBox = [100, 100], keepAspectRatio } = definition;
  let scaleX = size.width / viewBox[0];
  let scaleY = size.height / viewBox[1];
  if (keepAspectRatio) {
    scaleX = scaleY = Math.min(scaleX, scaleY);
  }
  const x = (size.width - viewBox[0] * scaleX) / 2;
  const y = (size.height - viewBox[1] * scaleY) / 2;
  const draw = (part: string | ((size: NFlowDimensions) => string)) =>
    typeof part === 'string'
      ? transformPath(part, scaleX, scaleY, x, y)
      : part(size);
  return { path: draw(path), details: draw(details) };
}

/**
 * Points on the outline for the handles of each side. They share the side
 * without leaving the shape, so they are also right in a circle or a symbol.
 */
function getAnchors(
  path: string,
  ports: readonly NFlowShapePort[],
  size: NFlowDimensions,
): NFlowShapeAnchor[] {
  const parts = getOutlinePoints(path);
  const points = parts.flat();
  const box: NFlowRect =
    points.length > 0
      ? (() => {
          const xs = points.map((p) => p.x);
          const ys = points.map((p) => p.y);
          const x = Math.min(...xs);
          const y = Math.min(...ys);
          return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
        })()
      : { x: 0, y: 0, ...size };

  const place = (side: NFlowPosition, part: number): NFlowPoint => {
    const isSideways = side === 'left' || side === 'right';
    const across = isSideways ? 'y' : 'x';
    const along = isSideways ? 'x' : 'y';
    const at = isSideways ? box.y + box.height * part : box.x + box.width * part;
    const hits: number[] = [];
    for (const list of parts) {
      for (let i = 1; i < list.length; i++) {
        const [a, b] = [list[i - 1], list[i]];
        if (Math.min(a[across], b[across]) > at || Math.max(a[across], b[across]) < at) {
          continue;
        }
        const length = b[across] - a[across];
        if (length === 0) {
          hits.push(a[along], b[along]);
        } else {
          hits.push(a[along] + ((b[along] - a[along]) * (at - a[across])) / length);
        }
      }
    }
    const isFirst = side === 'left' || side === 'top';
    const start = isSideways ? box.x : box.y;
    const end = start + (isSideways ? box.width : box.height);
    const edge = hits.length
      ? (isFirst ? Math.min : Math.max)(...hits)
      : isFirst
        ? start
        : end;
    return isSideways ? { x: edge, y: at } : { x: at, y: edge };
  };

  const sideOf = (port: NFlowShapePort): NFlowPosition =>
    port.position ?? (port.type === 'source' ? 'right' : 'left');
  const order = ['target', 'source'] as const;
  return order.flatMap((type) =>
    ports
      .filter((port) => port.type === type)
      .map((port) => {
        const position = sideOf(port);
        const side = order
          .flatMap((t) => ports.filter((p) => p.type === t))
          .filter((p) => sideOf(p) === position);
        return {
          ...port,
          position,
          ...place(position, (side.indexOf(port) + 1) / (side.length + 1)),
        };
      }),
  );
}

/**
 * Returns how to draw a node with a shape: its outline, its colors and where
 * its handles are. `shapes` has the ones of the application.
 */
export function getShapeGeometry(
  node: NFlowNode,
  size: NFlowDimensions = getNodeDimensions(node),
  shapes?: readonly NFlowShapeDefinition[],
): NFlowShapeGeometry {
  const look = node.appearance ?? {};
  const definition = getShapeDefinition(look.shape, shapes);
  const { path, details } = getShapePath(definition, size);
  const strokeWidth = Number.isFinite(look.strokeWidth) ? look.strokeWidth! : 1.5;
  const fill = isColor(look.fill) ? look.fill : null;
  let anchors: NFlowShapeAnchor[] | undefined;
  return {
    shape: definition.name,
    path,
    details,
    color: isColor(look.color) ? look.color : DEFAULT_COLOR,
    fill,
    textColor: fill && !definition.textSide ? getTextColor(fill) : null,
    strokeWidth,
    dashes: getDashArray(look.strokeDash, strokeWidth),
    textY:
      definition.textSide === 'top'
        ? -14
        : definition.textSide === 'bottom'
          ? size.height + 14
          : size.height * (definition.textCenter ?? 0.5),
    textSide: definition.textSide ?? null,
    // The minimap draws thousands of shapes and does not use them.
    get anchors() {
      return (anchors ??= getAnchors(
        path,
        node.shapePorts ??
          definition.ports ?? [
            { id: 'in', type: 'target', position: node.targetPosition },
            { id: 'out', type: 'source', position: node.sourcePosition },
          ],
        size,
      ));
    },
  };
}

/** Resolve an edge by stable port ID even when the DOM is absent. */
export function getShapeAnchor(
  node: NFlowNode,
  origin: NFlowPoint,
  size: NFlowDimensions,
  type: NFlowShapePort['type'],
  id?: string | null,
  shapes?: readonly NFlowShapeDefinition[],
): (NFlowPoint & { position: NFlowPosition }) | undefined {
  if (node.type !== 'shape') return;
  const port = getShapeGeometry(node, size, shapes).anchors.find(
    (p) => p.type === type && (id == null || p.id === id),
  );
  return (
    port && {
      x: origin.x + port.x,
      y: origin.y + port.y,
      position: port.position,
    }
  );
}
