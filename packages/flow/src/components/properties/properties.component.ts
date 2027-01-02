import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import {
  getEdgePath,
  getMarkerShape,
  getNodeDimensions,
  type NFlowEdge,
  type NFlowEdgeType,
  type NFlowMarkerInput,
  type NFlowMarkerType,
  type NFlowNode,
  type NFlowPanelPosition,
  type NFlowStrokeDash,
} from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import { FlowChoiceComponent, type FlowChoice } from '../fields/choice.component.js';
import { FlowColorComponent } from '../fields/color.component.js';
import { createShapeIcon } from '../fields/icon.component.js';
import { FlowNumberComponent } from '../fields/number.component.js';
import { getAllShapes, getShapeLabel } from '../palette/palette.component.js';

/** A field of the data of a node in `<n-flow-properties>`. */
export interface NFlowPropertyField {
  /** Name of the field in `node.data`. */
  readonly key: string;
  readonly label: string;
  /** Default: `'text'`. */
  readonly type?: 'text' | 'multiline' | 'number' | 'switch' | 'choice';
  /** Values of a `choice`. */
  readonly options?: readonly { readonly value: string; readonly label: string }[];
}

const EDGE_TYPES: readonly NFlowEdgeType[] = [
  'bezier', 'smoothstep', 'step', 'straight', 'smart', 'tree', 'simplebezier',
];
const MARKERS: readonly NFlowMarkerType[] = [
  'arrow', 'arrowclosed', 'triangle', 'diamond', 'diamondopen', 'circle',
  'circleopen', 'square', 'bar', 'crowfoot', 'one', 'zeroorone', 'oneormany',
  'zeroormany',
];
const DASHES = ['solid', 'dashed', 'dotted', 'dashdot'] as const;
const WIDTHS = ['1', '1.5', '2', '3', '5'];

const DASH_ICONS: Record<(typeof DASHES)[number], string | undefined> = {
  solid: undefined,
  dashed: '6 5',
  dotted: '0.1 4.5',
  dashdot: '6 4 0.1 4',
};

const lineIcon = (dashes: string | undefined, width = 2) => ({
  viewBox: '0 0 28 12',
  paths: [{ d: 'M2 6H26', dashes, width }],
});

const markerIcon = (type: NFlowMarkerType | 'none', atStart: boolean) => {
  const turn = (path: string) =>
    path.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x: string, y: string) => `${-x},${y}`);
  const marker = type === 'none' ? null : getMarkerShape(type);
  const open = marker && marker.fill === 'background';
  const line = `M-20,0 L${open ? -10 : 0},0`;
  const draw = (path: string) => (atStart ? turn(path) : path);
  return {
    viewBox: atStart ? '-2 -8 24 16' : '-22 -8 24 16',
    paths: [
      { d: draw(line) },
      ...(marker ? [{ d: draw(marker.path), fill: marker.fill === 'line' }] : []),
    ],
  };
};

const edgeIcon = (type: NFlowEdgeType) => ({
  viewBox: '0 0 28 20',
  paths: [
    {
      d: getEdgePath(type === 'smart' || type === 'tree' ? 'smoothstep' : type, {
        sourceX: 2,
        sourceY: 3,
        sourcePosition: type === 'tree' ? 'bottom' : 'right',
        targetX: 26,
        targetY: 17,
        targetPosition: type === 'tree' ? 'top' : 'left',
        borderRadius: type === 'step' ? 0 : 5,
        offset: 2,
      }).path,
    },
    ...(type === 'smart' ? [{ d: 'M18 3h7v5h-7Z', fill: true, width: 0.5 }] : []),
    ...(type === 'tree' ? [{ d: 'M2 3V10H2V17' }] : []),
  ],
});

/** The value that all of them have, or `undefined` if they are not the same. */
function shared<T, V>(items: readonly T[], read: (item: T) => V): V | undefined {
  const value = read(items[0]);
  return items.every((item) => read(item) === value) ? value : undefined;
}

/**
 * Panel with the properties of the selection: texts, shape, colors, lines and
 * place. With several nodes or connections it changes all of them. What you
 * put inside it goes at the end.
 */
@Component({
  selector: 'n-flow-properties',
  standalone: true,
  imports: [FlowChoiceComponent, FlowColorComponent, FlowNumberComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]':
      '"nf-properties" + (flow() ? "" : " nf-panel nf-panel--" + position())',
    '[hidden]': '!flow() && !kind()',
    role: 'region',
    '[attr.aria-label]': 't.properties',
    'data-nf-nodrag': 'true',
    '(pointerdown)': '$event.stopPropagation()',
  },
  template: `
    @if (kind(); as kind) {
      <div class="nf-properties__head">{{ title() }}</div>
      @if (kind === 'node') {
        @for (field of dataFields(); track field.key) {
          <div class="nf-field">
            @switch (field.type) {
              @case ('switch') {
                <button
                  type="button"
                  role="switch"
                  class="nf-switch"
                  [attr.aria-checked]="dataOf(field.key) === true"
                  (click)="setData(field.key, dataOf(field.key) !== true)"
                >
                  <span>{{ field.label }}</span>
                  <span class="nf-switch__track" aria-hidden="true"></span>
                </button>
              }
              @case ('choice') {
                <span class="nf-field__label" aria-hidden="true">{{ field.label }}</span>
                <n-flow-choice
                  [label]="field.label"
                  [options]="field.options ?? []"
                  [value]="textOf(field.key)"
                  (choose)="setData(field.key, $event)"
                />
              }
              @case ('number') {
                <span class="nf-field__label" aria-hidden="true">{{ field.label }}</span>
                <n-flow-number
                  [label]="field.label"
                  [value]="numberOf(field.key)"
                  (pick)="setData(field.key, $event)"
                />
              }
              @case ('multiline') {
                <label>
                  <span class="nf-field__label">{{ field.label }}</span>
                  <textarea
                    #area
                    rows="3"
                    class="nf-field__input"
                    [value]="textOf(field.key) ?? ''"
                    [placeholder]="placeholderOf(field.key)"
                    (input)="setData(field.key, area.value)"
                  ></textarea>
                </label>
              }
              @default {
                <label>
                  <span class="nf-field__label">{{ field.label }}</span>
                  <input
                    #text
                    class="nf-field__input"
                    autocomplete="off"
                    [value]="textOf(field.key) ?? ''"
                    [placeholder]="placeholderOf(field.key)"
                    (input)="setData(field.key, text.value)"
                  />
                </label>
              }
            }
          </div>
        }
        @if (look(); as look) {
          <div class="nf-field">
            <span class="nf-field__label" aria-hidden="true">{{ t.shape }}</span>
            <n-flow-choice
              class="nf-choice--shapes"
              [label]="t.shape"
              [options]="shapeOptions()"
              [value]="look.shape"
              (choose)="setLook('shape', $event)"
            />
          </div>
          <div class="nf-field">
            <span class="nf-field__label" aria-hidden="true">{{ t.fill }}</span>
            <n-flow-color
              [label]="t.fill"
              [clearable]="true"
              [value]="look.fill"
              (pick)="setLook('fill', $event ?? undefined)"
            />
          </div>
          <div class="nf-field">
            <span class="nf-field__label" aria-hidden="true">{{ t.line }}</span>
            <n-flow-color
              [label]="t.lineColor"
              [value]="look.color"
              (pick)="setLook('color', $event ?? undefined)"
            />
            <n-flow-choice
              [label]="t.lineWidth"
              [options]="widths"
              [value]="look.strokeWidth"
              (choose)="setLook('strokeWidth', +$event)"
            />
            <n-flow-choice
              [label]="t.lineStyle"
              [options]="dashes"
              [value]="look.strokeDash"
              (choose)="setLook('strokeDash', $any($event))"
            />
          </div>
        }
        @if (place(); as place) {
          <div class="nf-field">
            <span class="nf-field__label" aria-hidden="true">{{ t.placeAndSize }}</span>
            <div class="nf-properties__numbers">
              @if (place.movable) {
                <n-flow-number short="X" [label]="t.horizontalPosition" [value]="place.x" (pick)="move('x', $event)" />
                <n-flow-number short="Y" [label]="t.verticalPosition" [value]="place.y" (pick)="move('y', $event)" />
              }
              @if (place.resizable) {
                <n-flow-number [short]="t.widthLetter" [label]="t.width" [min]="40" [value]="place.width" (pick)="resize('width', $event)" />
                <n-flow-number [short]="t.heightLetter" [label]="t.height" [min]="32" [value]="place.height" (pick)="resize('height', $event)" />
              }
            </div>
          </div>
        }
      } @else if (edge(); as edge) {
        @for (field of edgeTexts; track field) {
          <div class="nf-field">
            <label>
              <span class="nf-field__label">{{ t.edgeLabelFields[field] }}</span>
              <input
                #text
                class="nf-field__input"
                autocomplete="off"
                [value]="edge[field] ?? ''"
                [placeholder]="edge[field] === undefined ? t.mixedValues : ''"
                (input)="setEdge(field, text.value || undefined)"
              />
            </label>
          </div>
        }
        <div class="nf-field">
          <span class="nf-field__label" aria-hidden="true">{{ t.route }}</span>
          <n-flow-choice [label]="t.route" [options]="edgeTypes" [value]="edge.type" (choose)="setEdge('type', $any($event))" />
        </div>
        <div class="nf-field">
          <span class="nf-field__label" aria-hidden="true">{{ t.startOfLine }}</span>
          <n-flow-choice [label]="t.startOfLine" [options]="startMarkers" [value]="edge.markerStart" (choose)="setMarker('markerStart', $any($event))" />
        </div>
        <div class="nf-field">
          <span class="nf-field__label" aria-hidden="true">{{ t.endOfLine }}</span>
          <n-flow-choice [label]="t.endOfLine" [options]="endMarkers" [value]="edge.markerEnd" (choose)="setMarker('markerEnd', $any($event))" />
        </div>
        <div class="nf-field">
          <span class="nf-field__label" aria-hidden="true">{{ t.line }}</span>
          <n-flow-color
            [label]="t.lineColor"
            [clearable]="true"
            [value]="edge.strokeColor"
            (pick)="setEdge('strokeColor', $event ?? undefined)"
          />
          <n-flow-choice [label]="t.lineWidth" [options]="widths" [value]="edge.strokeWidth" (choose)="setEdge('strokeWidth', +$event)" />
          <n-flow-choice [label]="t.lineStyle" [options]="dashes" [value]="edge.strokeDash" (choose)="setEdge('strokeDash', $any($event))" />
        </div>
      }
      <ng-content />
    } @else if (flow()) {
      <p class="nf-properties__empty">{{ t.nothingSelected }}</p>
    }
  `,
})
export class NFlowPropertiesComponent {
  protected readonly t = injectNFlowMessages();
  private readonly ownStore = inject(NFlowStore, { optional: true });

  /** Place inside the canvas. */
  readonly position = input<NFlowPanelPosition>('top-right');
  /** Flow that it edits, when the panel is out of it: `<n-flow #flow>`. */
  readonly flow = input<{ readonly store: NFlowStore } | undefined>(undefined);
  /** Fields of the data of each node. By default, only its name. */
  readonly fields = input<
    ((node: NFlowNode) => readonly NFlowPropertyField[]) | undefined
  >(undefined);

  private readonly store = computed(() => {
    const store = this.flow()?.store ?? this.ownStore;
    if (!store) {
      throw new Error(
        'Put <n-flow-properties> inside <n-flow>, or give it the flow: <n-flow-properties [flow]="flow" />.',
      );
    }
    return store;
  });

  private readonly nodes = computed(() => this.store().selectedNodes());
  private readonly edges = computed(() => this.store().selectedEdges());

  protected readonly kind = computed<'node' | 'edge' | null>(() =>
    !this.store().interactive()
      ? null
      : this.nodes().length > 0
        ? 'node'
        : this.edges().length > 0
          ? 'edge'
          : null,
  );

  protected readonly title = computed(() => {
    const [nodes, edges] = [this.nodes(), this.edges()];
    if (this.kind() === 'edge') {
      return edges.length === 1
        ? this.store().edgeLabel(edges[0])
        : this.t.edgeCount(edges.length);
    }
    return nodes.length === 1
      ? this.store().nodeLabel(nodes[0].id)
      : this.t.nodeCount(nodes.length);
  });

  // Data

  protected readonly dataFields = computed<readonly NFlowPropertyField[]>(() => {
    const nodes = this.nodes();
    const read = this.fields();
    if (!read) {
      const keyOf = (node: NFlowNode) =>
        node.type === 'shape' || node.type === 'lanes' || node.record || typeof node.data['title'] === 'string'
          ? 'title'
          : 'label';
      const key = shared(nodes, keyOf);
      return key ? [{ key, label: this.t.nodeName }] : [];
    }
    const [first, ...others] = nodes.map((node) => read(node));
    return first.filter((field) =>
      others.every((list) =>
        list.some((item) => item.key === field.key && item.type === field.type),
      ),
    );
  });

  protected dataOf(key: string): unknown {
    return shared(this.nodes(), (node) => node.data[key]);
  }

  protected textOf(key: string): string | null {
    const value = this.dataOf(key);
    return value === undefined || value === null ? null : String(value);
  }

  protected numberOf(key: string): number | null {
    const value = this.dataOf(key);
    return typeof value === 'number' ? value : null;
  }

  protected placeholderOf(key: string): string {
    return this.dataOf(key) === undefined && this.nodes().length > 1
      ? this.t.mixedValues
      : '';
  }

  protected setData(key: string, value: unknown): void {
    this.changeNodes(key, (node) => ({ data: { ...node.data, [key]: value } }));
  }

  private changeNodes(
    key: string,
    change: (node: NFlowNode) => Partial<NFlowNode>,
  ): void {
    this.store().updateNodes(
      this.nodes().map((node) => node.id),
      change,
      key,
    );
  }

  // Look of the shapes

  protected readonly look = computed(() => {
    const nodes = this.nodes();
    if (!nodes.every((node) => node.type === 'shape')) {
      return null;
    }
    const width = shared(nodes, (node) => node.appearance?.strokeWidth ?? 1.5);
    const dash = shared(nodes, (node) => node.appearance?.strokeDash ?? 'solid');
    return {
      shape: shared(nodes, (node) => node.appearance?.shape ?? 'rectangle') ?? null,
      // Nothing is checked when they have different colors.
      fill: shared(nodes, (node) => node.appearance?.fill ?? null) ?? this.mixed(nodes, 'fill'),
      color: shared(nodes, (node) => node.appearance?.color ?? '#659bff') ?? '',
      strokeWidth: width === undefined ? null : String(width),
      strokeDash: typeof dash === 'string' ? dash : null,
    };
  });

  private mixed(nodes: readonly NFlowNode[], key: 'fill'): string | null {
    return nodes.some((node) => node.appearance?.[key]) ? '' : null;
  }

  protected setLook(
    key: 'shape' | 'color' | 'fill' | 'strokeWidth' | 'strokeDash',
    value: string | number | undefined,
  ): void {
    this.changeNodes(key, (node) => ({
      appearance: { ...node.appearance, [key]: value },
    }));
  }

  protected readonly shapeOptions = computed<readonly FlowChoice[]>(() =>
    getAllShapes(this.store().shapes()).map((shape) => ({
      value: shape.name,
      label: getShapeLabel(shape, this.t),
      icon: createShapeIcon(shape),
    })),
  );

  // Place and size

  protected readonly place = computed(() => {
    const nodes = this.nodes();
    const measured = this.store().nodeMeasurements();
    const sizes = nodes.map((node) => getNodeDimensions(node, measured));
    const movable =
      nodes.length === 1 && nodes[0].draggable !== false;
    // The lanes and the fields have their own sizes.
    const resizable = nodes.every(
      (node) => node.resizable !== false && !node.lanes && !node.record,
    );
    const width = shared(sizes, (size) => Math.round(size.width));
    const height = shared(sizes, (size) => Math.round(size.height));
    return movable || resizable
      ? {
          movable,
          resizable,
          x: Math.round(nodes[0].position.x),
          y: Math.round(nodes[0].position.y),
          width: width ?? null,
          height: height ?? null,
        }
      : null;
  });

  protected move(axis: 'x' | 'y', value: number): void {
    this.changeNodes(axis, (node) => ({
      position: { ...node.position, [axis]: value },
    }));
  }

  protected resize(side: 'width' | 'height', value: number): void {
    const measured = this.store().nodeMeasurements();
    this.changeNodes(side, (node) => ({
      ...getNodeDimensions(node, measured),
      [side]: value,
    }));
  }

  // Connections

  protected readonly edgeTexts = ['label', 'startLabel', 'endLabel'] as const;

  protected readonly edge = computed(() => {
    const edges = this.edges();
    const defaults = this.store().defaultEdgeOptions();
    const marker = (input: NFlowMarkerInput | undefined) =>
      typeof input === 'object' ? input.type : (input ?? 'none');
    const width = shared(edges, (e) => e.strokeWidth ?? defaults.strokeWidth ?? 2);
    const dash = shared(edges, (e) => e.strokeDash ?? defaults.strokeDash ?? 'solid');
    const color = shared(edges, (e) => e.strokeColor ?? defaults.strokeColor ?? null);
    return {
      label: shared(edges, (e) => e.label ?? ''),
      startLabel: shared(edges, (e) => e.startLabel ?? ''),
      endLabel: shared(edges, (e) => e.endLabel ?? ''),
      type: shared(edges, (e) => e.type ?? defaults.type ?? 'bezier') ?? null,
      markerStart: shared(edges, (e) => marker(e.markerStart ?? defaults.markerStart)) ?? null,
      markerEnd: shared(edges, (e) => marker(e.markerEnd ?? defaults.markerEnd)) ?? null,
      strokeWidth: width === undefined ? null : String(width),
      strokeDash: typeof dash === 'string' ? dash : null,
      strokeColor: color === undefined ? '' : color,
    };
  });

  protected setEdge<K extends keyof NFlowEdge>(key: K, value: NFlowEdge[K]): void {
    this.changeEdges(key, () => ({ [key]: value }));
  }

  protected setMarker(
    key: 'markerStart' | 'markerEnd',
    type: NFlowMarkerType | 'none',
  ): void {
    this.changeEdges(key, (edge) => {
      const old = edge[key];
      return {
        [key]: type !== 'none' && typeof old === 'object' ? { ...old, type } : type,
      };
    });
  }

  private changeEdges(
    key: string,
    change: (edge: NFlowEdge) => Partial<NFlowEdge>,
  ): void {
    this.store().updateEdges(
      this.edges().map((edge) => edge.id),
      change,
      key,
    );
  }

  protected readonly widths: readonly FlowChoice[] = WIDTHS.map((value) => ({
    value,
    label: this.t.pixels(+value),
    icon: lineIcon(undefined, +value),
  }));
  protected readonly dashes: readonly FlowChoice[] = DASHES.map((value) => ({
    value,
    label: this.t.dashes[value],
    icon: lineIcon(DASH_ICONS[value]),
  })) satisfies readonly (FlowChoice & { value: NFlowStrokeDash })[];
  protected readonly edgeTypes: readonly FlowChoice[] = EDGE_TYPES.map(
    (value) => ({
      value,
      label: this.t.edgeTypes[value],
      icon: edgeIcon(value),
    }),
  );
  protected readonly startMarkers = this.markerOptions(true);
  protected readonly endMarkers = this.markerOptions(false);

  private markerOptions(atStart: boolean): readonly FlowChoice[] {
    return (['none', ...MARKERS] as const).map((value) => ({
      value,
      label: this.t.markers[value],
      icon: markerIcon(value, atStart),
    }));
  }
}
