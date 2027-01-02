import type {
  NFlowDimensions,
  NFlowShapeDefinition,
  NFlowShapePort,
} from '@neuralangular/angular-flow/core';

/** Names of the BPMN symbols, for `appearance.shape`. */
export type NFlowBpmnShape =
  | 'bpmn-start'
  | 'bpmn-start-message'
  | 'bpmn-start-timer'
  | 'bpmn-event'
  | 'bpmn-event-message'
  | 'bpmn-event-timer'
  | 'bpmn-end'
  | 'bpmn-end-message'
  | 'bpmn-end-terminate'
  | 'bpmn-task'
  | 'bpmn-user-task'
  | 'bpmn-service-task'
  | 'bpmn-script-task'
  | 'bpmn-send-task'
  | 'bpmn-subprocess'
  | 'bpmn-exclusive'
  | 'bpmn-parallel'
  | 'bpmn-inclusive'
  | 'bpmn-event-gateway'
  | 'bpmn-data'
  | 'bpmn-store'
  | 'bpmn-annotation';

type Draw = (size: NFlowDimensions) => string;

const IN: NFlowShapePort = { id: 'in', type: 'target', position: 'left' };
const OUT: NFlowShapePort = { id: 'out', type: 'source', position: 'right' };
const GATEWAY: readonly NFlowShapePort[] = [
  IN,
  OUT,
  { id: 'top', type: 'source', position: 'top' },
  { id: 'bottom', type: 'source', position: 'bottom' },
];

const ring = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;

/** Draws something in the middle, where `m` is the radius of the shape. */
const centered =
  (...parts: ((x: number, y: number, m: number) => string)[]): Draw =>
  ({ width, height }) =>
    parts
      .map((part) => part(width / 2, height / 2, Math.min(width, height) / 2))
      .join('');

const circle = centered(ring);
const inner = (x: number, y: number, m: number) =>
  ring(x, y, Math.max(1, m - 4));
/** Lines do not have a fill, so what is solid has one next to another. */
const solid =
  (from: number, to: number) => (x: number, y: number, m: number) => {
    let path = '';
    for (let r = m * from; r > Math.max(0.5, m * to); r -= 1.1)
      path += ring(x, y, r);
    return path;
  };
const letter = (x: number, y: number, m: number) => {
  const [w, h] = [m * 0.5, m * 0.35];
  return `M${x - w} ${y - h}H${x + w}V${y + h}H${x - w}ZL${x} ${y + h * 0.15}L${x + w} ${y - h}`;
};
const clock = (x: number, y: number, m: number) =>
  `${ring(x, y, m * 0.55)}M${x} ${y - m * 0.38}V${y}L${x + m * 0.26} ${y + m * 0.1}`;
const cross = (x: number, y: number, m: number) => {
  const c = m * 0.26;
  return `M${x - c} ${y - c}L${x + c} ${y + c}M${x + c} ${y - c}L${x - c} ${y + c}`;
};
const plus = (x: number, y: number, m: number) => {
  const c = m * 0.38;
  return `M${x - c} ${y}H${x + c}M${x} ${y - c}V${y + c}`;
};

const diamond: Draw = ({ width: w, height: h }) =>
  `M${w / 2} 0L${w} ${h / 2}L${w / 2} ${h}L0 ${h / 2}Z`;
const box: Draw = ({ width: w, height: h }) => {
  const r = Math.min(10, w / 2, h / 2);
  return `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
};
const corner: Draw = ({ width: w, height: h }) => {
  const c = Math.min(14, w / 3, h / 3);
  return `M0 0H${w - c}L${w} ${c}V${h}H0Z`;
};
const fold: Draw = ({ width: w, height: h }) => {
  const c = Math.min(14, w / 3, h / 3);
  return `M${w - c} 0V${c}H${w}`;
};
const store: Draw = ({ width: w, height: h }) => {
  const e = h / 7;
  return `M0 ${e}A${w / 2} ${e} 0 0 1 ${w} ${e}V${h - e}A${w / 2} ${e} 0 0 1 0 ${h - e}Z`;
};
const storeLines: Draw = ({ width: w, height: h }) => {
  const e = h / 7;
  return [e, 2 * e]
    .map((y) => `M0 ${y}A${w / 2} ${e} 0 0 0 ${w} ${y}`)
    .join('');
};

// Icons of the tasks, in the top left corner.
const person: Draw = () => `${ring(15, 11, 3.5)}M8 23C8 14.5 22 14.5 22 23Z`;
const gear: Draw = () => {
  let teeth = '';
  for (let i = 0; i < 8; i++) {
    const [x, y] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)];
    teeth += `M${(15 + x * 5.5).toFixed(2)} ${(15 + y * 5.5).toFixed(2)}L${(15 + x * 8).toFixed(2)} ${(15 + y * 8).toFixed(2)}`;
  }
  return `${ring(15, 15, 5.5)}${ring(15, 15, 2)}${teeth}`;
};
const script: Draw = () =>
  'M11 8H22C19 11 19 13 21 15.5C23 18 22 20 20 22H9C12 20 12 18 10 15.5C8 13 9 10 11 8ZM13 12H17M14 15H18M15 18H19';
const mail: Draw = () => 'M8 9H23V19H8ZL15.5 15L23 9';
const inside: Draw = ({ width: w, height: h }) => {
  const [x, y] = [w / 2, h - 9];
  return `M${x - 7} ${h}V${h - 15}H${x + 7}V${h}M${x - 4} ${y + 1}H${x + 4}M${x} ${y - 3}V${y + 5}`;
};

const event = (ports: readonly NFlowShapePort[], details?: Draw) => ({
  path: circle,
  details,
  ports,
  size: { width: 48, height: 48 },
  textSide: 'bottom' as const,
});
const task = (details?: Draw) => ({
  path: box,
  details,
  ports: [IN, OUT],
  size: { width: 150, height: 80 },
  ...(details && details !== inside ? { textCenter: 0.58 } : {}),
});
const gateway = (details: Draw) => ({
  path: diamond,
  details,
  ports: GATEWAY,
  size: { width: 56, height: 56 },
  textSide: 'top' as const,
});

const SHAPES: Readonly<
  Record<
    NFlowBpmnShape,
    Omit<NFlowShapeDefinition, 'name' | 'label' | 'category'>
  >
> = {
  'bpmn-start': event([OUT]),
  'bpmn-start-message': event([OUT], centered(letter)),
  'bpmn-start-timer': event([OUT], centered(clock)),
  'bpmn-event': event([IN, OUT], centered(inner)),
  'bpmn-event-message': event([IN, OUT], centered(inner, letter)),
  'bpmn-event-timer': event([IN, OUT], centered(inner, clock)),
  'bpmn-end': event([IN], centered(solid(0.97, 0.86))),
  'bpmn-end-message': event([IN], centered(solid(0.97, 0.86), letter)),
  'bpmn-end-terminate': event(
    [IN],
    centered(solid(0.97, 0.86), solid(0.58, 0)),
  ),
  'bpmn-task': task(),
  'bpmn-user-task': task(person),
  'bpmn-service-task': task(gear),
  'bpmn-script-task': task(script),
  'bpmn-send-task': task(mail),
  'bpmn-subprocess': task(inside),
  'bpmn-exclusive': gateway(centered(cross)),
  'bpmn-parallel': gateway(centered(plus)),
  'bpmn-inclusive': gateway(centered((x, y, m) => ring(x, y, m * 0.4))),
  'bpmn-event-gateway': gateway(
    centered(
      (x, y, m) => ring(x, y, m * 0.5),
      (x, y, m) => ring(x, y, m * 0.4),
    ),
  ),
  'bpmn-data': {
    path: corner,
    details: fold,
    size: { width: 44, height: 56 },
    textSide: 'bottom',
  },
  'bpmn-store': {
    path: store,
    details: storeLines,
    size: { width: 64, height: 56 },
    textSide: 'bottom',
  },
  'bpmn-annotation': {
    path: ({ height: h }) => `M12 0H0V${h}H12`,
    ports: [IN],
    size: { width: 150, height: 56 },
  },
};

const createShapes = (labels: Readonly<Record<NFlowBpmnShape, string>>) =>
  (Object.keys(SHAPES) as NFlowBpmnShape[]).map(
    (name): NFlowShapeDefinition => ({
      name,
      label: labels[name],
      category: 'BPMN',
      ...SHAPES[name],
    }),
  );

/**
 * Symbols of BPMN for the `shapes` input of the flow. They are only drawings:
 * the flow does not check the rules of BPMN. Its pools are the nodes with lanes.
 */
export const N_FLOW_BPMN_SHAPES: readonly NFlowShapeDefinition[] =
  /* @__PURE__ */ createShapes({
    'bpmn-start': 'Start',
    'bpmn-start-message': 'Start with a message',
    'bpmn-start-timer': 'Start at a time',
    'bpmn-event': 'Intermediate event',
    'bpmn-event-message': 'Message',
    'bpmn-event-timer': 'Wait',
    'bpmn-end': 'End',
    'bpmn-end-message': 'End with a message',
    'bpmn-end-terminate': 'End of everything',
    'bpmn-task': 'Task',
    'bpmn-user-task': 'User task',
    'bpmn-service-task': 'Service task',
    'bpmn-script-task': 'Script task',
    'bpmn-send-task': 'Send task',
    'bpmn-subprocess': 'Subprocess',
    'bpmn-exclusive': 'Exclusive gateway',
    'bpmn-parallel': 'Parallel gateway',
    'bpmn-inclusive': 'Inclusive gateway',
    'bpmn-event-gateway': 'Event gateway',
    'bpmn-data': 'Data',
    'bpmn-store': 'Data store',
    'bpmn-annotation': 'Annotation',
  });

/** `N_FLOW_BPMN_SHAPES` with their names in Spanish. */
export const N_FLOW_BPMN_SHAPES_ES: readonly NFlowShapeDefinition[] =
  /* @__PURE__ */ createShapes({
    'bpmn-start': 'Inicio',
    'bpmn-start-message': 'Inicio con un mensaje',
    'bpmn-start-timer': 'Inicio a una hora',
    'bpmn-event': 'Evento intermedio',
    'bpmn-event-message': 'Mensaje',
    'bpmn-event-timer': 'Espera',
    'bpmn-end': 'Fin',
    'bpmn-end-message': 'Fin con un mensaje',
    'bpmn-end-terminate': 'Fin de todo',
    'bpmn-task': 'Tarea',
    'bpmn-user-task': 'Tarea de usuario',
    'bpmn-service-task': 'Tarea de servicio',
    'bpmn-script-task': 'Tarea de script',
    'bpmn-send-task': 'Tarea de envío',
    'bpmn-subprocess': 'Subproceso',
    'bpmn-exclusive': 'Puerta exclusiva',
    'bpmn-parallel': 'Puerta paralela',
    'bpmn-inclusive': 'Puerta inclusiva',
    'bpmn-event-gateway': 'Puerta de eventos',
    'bpmn-data': 'Datos',
    'bpmn-store': 'Almacén de datos',
    'bpmn-annotation': 'Anotación',
  });
