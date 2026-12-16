import type {
  NFlowDimensions,
  NFlowNode,
  NFlowPoint,
  NFlowShapePort,
} from './types.js';
import { getNodeDimensions } from './viewport.js';

const defaultPorts: NFlowShapePort[] = [
  { id: 'in', type: 'target' },
  { id: 'out', type: 'source' },
];

/** Local SVG outline and handle centers shared by the editor and static renderers. */
export function getShapeGeometry(
  node: NFlowNode,
  size: NFlowDimensions = getNodeDimensions(node),
) {
  const { width: w, height: h } = size;
  const x = w / 2,
    y = h / 2,
    r = Math.min(x, y);
  const shape = node.appearance?.shape ?? 'rectangle';
  const accent = node.appearance?.color;
  const color = accent && /^#[0-9a-f]{6}$/i.test(accent) ? accent : '#659bff';
  let path: string;
  // t is the signed distance from the horizontal midline, normalized to [-1, 1].
  let extent = (_t: number) => x;
  switch (shape) {
    case 'circle':
      path = `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
      extent = (t) => r * Math.sqrt(1 - t * t);
      break;
    case 'diamond':
      path = `M${x} 0L${w} ${y}L${x} ${h}L0 ${y}Z`;
      extent = (t) => x * (1 - Math.abs(t));
      break;
    case 'hexagon':
      path = `M${x / 2} 0H${1.5 * x}L${w} ${y}L${1.5 * x} ${h}H${x / 2}L0 ${y}Z`;
      extent = (t) => x * (1 - Math.abs(t) / 2);
      break;
    default:
      path = `M0 0H${w}V${h}H0Z`;
  }
  const ports = node.shapePorts ?? defaultPorts;
  const anchors = (['target', 'source'] as const).flatMap((type) => {
    const side = ports.filter((port) => port.type === type);
    return side.map((port, i) => {
      const t = (2 * (i + 1)) / (side.length + 1) - 1;
      return {
        ...port,
        x: x + (type === 'source' ? 1 : -1) * extent(t),
        y: y + t * (shape === 'circle' ? r : y),
      };
    });
  });
  return { path, color, anchors, shape };
}

/** Resolve an edge by stable port ID even when the DOM is absent. */
export function getShapeAnchor(
  node: NFlowNode,
  origin: NFlowPoint,
  size: NFlowDimensions,
  type: NFlowShapePort['type'],
  id?: string | null,
): NFlowPoint | undefined {
  if (node.type !== 'shape') return;
  const port = getShapeGeometry(node, size).anchors.find(
    (p) => p.type === type && (id == null || p.id === id),
  );
  return port && { x: origin.x + port.x, y: origin.y + port.y };
}
