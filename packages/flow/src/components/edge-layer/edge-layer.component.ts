import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  output,
  viewChild,
} from '@angular/core';
import {
  getClosestPathPosition,
  getMarkerShape,
  getPathDirections,
  type NFlowEdge,
  type NFlowEndLabelPlace,
  type NFlowPoint,
} from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import {
  NFlowStore,
  type NFlowEdgeLabelField,
  type NFlowEdgePart,
  type NFlowResolvedEdge,
  type NFlowResolvedMarker,
} from '../../store/flow.store.js';
import { NFlowAutoPan } from '../../utils/auto-pan.js';
import { focusCanvas } from '../../utils/focus.js';
import { injectNFlowFormat } from '../../utils/format.js';
import { keepTouch } from '../../utils/touch.js';

/** Distance from a node to the grip that reconnects an edge, past its handle. */
const RECONNECT_OFFSET = 18;

/** A press that moves less than this, in pixels, is a click. */
const DRAG_THRESHOLD = 3;

@Component({
  selector: 'n-flow-edge-layer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-edge-layer',
    '(touchmove)': 'onTouchMove($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerCancel($event)',
  },
  template: `
    <svg
      class="nf-edges-svg"
      width="1"
      height="1"
      role="group"
      [attr.aria-label]="t.connections"
    >
      <defs>
        @for (marker of store.resolvedMarkers(); track marker.id) {
          <marker
            [attr.id]="marker.id"
            [attr.markerWidth]="marker.width"
            [attr.markerHeight]="marker.height"
            viewBox="-12 -8 14 16"
            [attr.refX]="markerOffset(marker)"
            refY="0"
            orient="auto-start-reverse"
            markerUnits="userSpaceOnUse"
          >
            @let shape = markerShape(marker.type);
            <path
              [attr.d]="shape.path"
              [attr.fill]="
                shape.fill === 'line'
                  ? marker.color
                  : shape.fill === 'background'
                    ? 'var(--nf-bg)'
                    : 'none'
              "
              [attr.stroke]="marker.color"
              [attr.stroke-width]="shape.fill === 'line' ? 1 : marker.strokeWidth"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </marker>
        }

        <filter
          [attr.id]="store.instanceId + '-pulse-glow'"
          x="-50%"
          y="-50%"
          width="200%"
          height="200%"
        >
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <!-- Magnetic Alignment Helper Lines -->
      @for (line of store.helperLines(); track $index) {
        @if (line.orientation === 'vertical') {
          <line
            class="nf-helper-line"
            [attr.x1]="line.position"
            [attr.y1]="line.start"
            [attr.x2]="line.position"
            [attr.y2]="line.end"
          />
        } @else {
          <line
            class="nf-helper-line"
            [attr.x1]="line.start"
            [attr.y1]="line.position"
            [attr.x2]="line.end"
            [attr.y2]="line.position"
          />
        }
      }

      @for (item of svgEdges(); track item.edge.id) {
        <g
          class="nf-edge"
          role="img"
          [class.nf-edge--selected]="item.selected"
          [class.nf-edge--hovered]="item.hovered"
          [class.nf-edge--match]="store.matchedEdgeIds().has(item.edge.id)"
          [class.nf-edge--exec-active]="!!item.execution?.active"
          [class.nf-edge--diff-added]="item.diffStatus === 'added'"
          [class.nf-edge--diff-modified]="item.diffStatus === 'modified'"
          [class.nf-edge--diff-removed]="item.diffStatus === 'removed'"
          [class.nf-edge--animated]="
            item.animation === 'dash' || item.animation === 'both'
          "
          [attr.data-edge-id]="item.edge.id"
          [attr.data-exec-status]="item.execution?.status ?? null"
          [attr.data-diff-status]="item.diffStatus ?? null"
          [attr.aria-label]="store.edgeLabel(item.edge)"
          (pointerdown)="onEdgePointerDown($event, item.edge)"
          (dblclick)="onEdgeDoubleClick($event, item.edge)"
          (pointerenter)="store.hoverEdge(item.edge.id)"
          (pointerleave)="onEdgePointerLeave(item.edge.id)"
        >
          <!-- Wide invisible interaction hit target -->
          <path
            class="nf-edge__hit"
            [attr.d]="item.path"
            fill="none"
            stroke="transparent"
            stroke-width="18"
          />

          <!-- Soft selection halo -->
          @if (item.selected) {
            <path
              class="nf-edge__selection-glow"
              [attr.d]="item.path"
              fill="none"
              [attr.stroke]="item.strokeColor"
              [attr.stroke-width]="item.strokeWidth + 6"
            />
          }

          <!-- Primary connector path -->
          <path
            class="nf-edge__path"
            [class.nf-edge__path--dash]="
              item.animation === 'dash' || item.animation === 'both'
            "
            [attr.d]="item.path"
            fill="none"
            [attr.stroke]="item.strokeColor"
            [attr.stroke-width]="item.selected ? item.strokeWidth + 0.75 : item.strokeWidth"
            [style.stroke-linecap]="item.lineCap"
            [style.stroke-dasharray]="
              item.dashes.length > 0 ? item.dashes.join(' ') : null
            "
            [style.--nf-edge-dash-end]="dashEnd(item.dashes)"
            [attr.marker-start]="
              item.markerStartId ? 'url(#' + item.markerStartId + ')' : null
            "
            [attr.marker-end]="
              item.markerEndId ? 'url(#' + item.markerEndId + ')' : null
            "
          />

          <!-- Data packet / energy pulse travelling along the exact SVG path -->
          @if (item.animation === 'pulse' || item.animation === 'both') {
            <circle
              class="nf-edge__pulse"
              r="3.8"
              [attr.fill]="item.pulseColor"
              [attr.filter]="'url(#' + store.instanceId + '-pulse-glow)'"
            >
              <animateMotion
                [attr.path]="item.path"
                [attr.dur]="item.pulseDuration + 's'"
                repeatCount="indefinite"
              />
            </circle>
          }

          <!-- Points and parts of the line that move when selected -->
          @for (
            part of store.edgeParts().get(item.edge.id);
            track part.kind + part.index
          ) {
            @let active = isActive(item.edge.id, part);
            @switch (part.kind) {
              @case ('point') {
                <circle
                  class="nf-edge__waypoint"
                  [class.nf-edge__part--active]="active"
                  [attr.cx]="part.x"
                  [attr.cy]="part.y"
                  r="6.5"
                  data-nf-nodrag="true"
                  (pointerdown)="onPartDown($event, item, part)"
                  (dblclick)="onWaypointRemove($event, item.edge.id, part.index)"
                >
                  <title>{{ t.moveWaypoint }}</title>
                </circle>
              }
              @case ('segment') {
                <g
                  class="nf-edge__segment"
                  [class.nf-edge__segment--horizontal]="part.horizontal"
                  [class.nf-edge__part--active]="active"
                  [attr.transform]="
                    'translate(' + part.x + ',' + part.y + ')' +
                    (part.horizontal ? '' : ' rotate(90)')
                  "
                  data-nf-nodrag="true"
                  (pointerdown)="onPartDown($event, item, part)"
                >
                  <rect class="nf-edge__segment-hit" x="-16" y="-10" width="32" height="20" />
                  <rect class="nf-edge__segment-bar" x="-10" y="-4" width="20" height="8" rx="4" />
                  <title>{{ t.moveSegment }}</title>
                </g>
              }
              @case ('gap') {
                <g
                  class="nf-edge__add-waypoint"
                  [class.nf-edge__part--active]="active"
                  [attr.transform]="'translate(' + part.x + ',' + part.y + ')'"
                  data-nf-nodrag="true"
                  (pointerdown)="onPartDown($event, item, part)"
                >
                  <circle r="8" class="nf-edge__add-waypoint-bg" />
                  <path d="M-3.5 0h7M0 -3.5v7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                  <title>{{ t.addWaypoint }}</title>
                </g>
              }
            }
          }

          <!-- Draggable Edge Reconnect Anchors when selected or hovered -->
          @if (
            store.reconnectableEdges() &&
            store.interactive() &&
            (item.selected || item.hovered) &&
            !store.isLocked(item.edge)
          ) {
            @let grips = reconnectGrips(item);
            <circle
              class="nf-edge__reconnect-handle"
              [attr.cx]="grips.source.x"
              [attr.cy]="grips.source.y"
              r="6"
              data-nf-nodrag="true"
              (pointerdown)="onReconnectDown($event, item.edge.id, 'source')"
            >
              <title>{{ t.reconnectSource }}</title>
            </circle>
            <circle
              class="nf-edge__reconnect-handle"
              [attr.cx]="grips.target.x"
              [attr.cy]="grips.target.y"
              r="6"
              data-nf-nodrag="true"
              (pointerdown)="onReconnectDown($event, item.edge.id, 'target')"
            >
              <title>{{ t.reconnectTarget }}</title>
            </circle>
          }
        </g>
      }

      <!-- Proximity Auto-Connect Ghost Preview -->
      @if (store.resolvedProximityLine(); as prox) {
        <g class="nf-proximity-line" aria-hidden="true">
          <path
            class="nf-proximity-line__path"
            [attr.d]="prox.path"
            fill="none"
          />
          <circle
            class="nf-proximity-line__dot"
            [attr.cx]="prox.candidate.sourcePoint.x"
            [attr.cy]="prox.candidate.sourcePoint.y"
            r="5"
          />
          <circle
            class="nf-proximity-line__dot"
            [attr.cx]="prox.candidate.targetPoint.x"
            [attr.cy]="prox.candidate.targetPoint.y"
            r="5"
          />
        </g>
      }

      <!-- Connections that wait for an answer -->
      @for (path of store.resolvedPendingLines(); track $index) {
        <path
          class="nf-connection-line__path nf-connection-line__path--pending"
          [attr.d]="path"
          fill="none"
          aria-hidden="true"
        />
      }

      <!-- Live magnetic connection / reconnection preview line -->
      @if (store.resolvedConnectionLine(); as conn) {
        <g class="nf-connection-line" aria-hidden="true">
          <path
            class="nf-connection-line__path"
            [class.nf-connection-line__path--snapped-valid]="
              conn.snapTarget?.valid === true
            "
            [class.nf-connection-line__path--snapped-invalid]="
              conn.snapTarget?.valid === false
            "
            [attr.d]="conn.path"
            fill="none"
          />

          @if (conn.snapTarget; as snap) {
            <circle
              class="nf-connection-line__magnet-ring"
              [class.nf-connection-line__magnet-ring--valid]="snap.valid"
              [class.nf-connection-line__magnet-ring--invalid]="!snap.valid"
              [attr.cx]="snap.point.x"
              [attr.cy]="snap.point.y"
              r="11"
              fill="none"
            />
          } @else {
            <circle
              class="nf-connection-line__cursor-dot"
              [attr.cx]="conn.toPoint.x"
              [attr.cy]="conn.toPoint.y"
              r="4"
            />
          }
        </g>
      }
    </svg>

    <!-- Crisp HTML overlay for edge labels & execution payload badges (hidden in minimal LOD) -->
    @if (store.lodLevel() !== 'minimal') {
      <div class="nf-edge-labels">
        @for (item of store.resolvedEdges(); track item.edge.id) {
          @if (
            store.showExecutionTelemetry() &&
            item.execution &&
            (item.execution.payload !== undefined || item.execution.payloadLabel)
          ) {
            <button
              type="button"
              class="nf-edge-payload-chip"
              [class.nf-edge-payload-chip--active]="!!item.execution.active"
              [class.nf-edge-payload-chip--selected]="
                store.inspectedTarget()?.kind === 'edge' &&
                store.inspectedTarget()?.id === item.edge.id
              "
              [attr.data-status]="item.execution.status"
              [style.transform]="
                'translate(-50%, -50%) translate3d(' +
                item.labelX +
                'px, ' +
                item.labelY +
                'px, 0)'
              "
              data-nf-nodrag="true"
              (pointerdown)="$event.stopPropagation()"
              (click)="onPayloadChipClick($event, item.edge.id)"
              [title]="t.inspectEdge(store.edgeLabel(item.edge))"
            >
              <span class="nf-edge-payload-chip__icon" aria-hidden="true">&#123;&#125;</span>
              <span class="nf-edge-payload-chip__text">
                {{
                  item.execution.payloadLabel ||
                  (item.execution.tokens
                    ? format.number(item.execution.tokens) + ' tok'
                    : t.payload)
                }}
              </span>
              @if (item.execution.latencyMs !== undefined) {
                <span class="nf-edge-payload-chip__meta">{{ format.duration(item.execution.latencyMs) }}</span>
              }
            </button>
          } @else if (item.edge.label && !isEditing(item.edge.id, 'label')) {
            <button
              type="button"
              class="nf-edge-label"
              [attr.data-edge-id]="item.edge.id"
              [class.nf-edge-label--selected]="item.selected"
              [class.nf-edge-label--active]="isActiveLabel(item.edge.id, 'label')"
              [title]="store.interactive() && store.editableLabels() ? t.editEdgeLabel : ''"
              [style.transform]="
                'translate(-50%, -50%) translate3d(' +
                item.labelX +
                'px, ' +
                item.labelY +
                'px, 0)'
              "
              data-nf-nodrag="true"
              [attr.aria-pressed]="item.selected"
              (pointerdown)="onLabelDown($event, item)"
              (click)="onLabelClick($event, item.edge)"
              (dblclick)="onLabelDoubleClick($event, item.edge, 'label')"
              (pointerenter)="store.hoverEdge(item.edge.id)"
              (pointerleave)="onEdgePointerLeave(item.edge.id)"
            >
              {{ item.edge.label }}
            </button>
          }

          @for (end of endLabels; track end.field) {
            @let place = item[end.place];
            @if (item.edge[end.field] && place && !isEditing(item.edge.id, end.field)) {
              <button
                type="button"
                class="nf-edge-label nf-edge-label--end"
                [attr.data-edge-id]="item.edge.id"
                [class.nf-edge-label--selected]="item.selected"
                [class.nf-edge-label--active]="isActiveLabel(item.edge.id, end.field)"
                [style.transform]="endLabelTransform(place)"
                data-nf-nodrag="true"
                [attr.aria-pressed]="item.selected"
                (pointerdown)="$event.stopPropagation()"
                (click)="onLabelClick($event, item.edge)"
                (dblclick)="onLabelDoubleClick($event, item.edge, end.field)"
                (pointerenter)="store.hoverEdge(item.edge.id)"
                (pointerleave)="onEdgePointerLeave(item.edge.id)"
              >
                {{ item.edge[end.field] }}
              </button>
            }
          }
        }
      </div>
    }

    @if (labelEditor(); as editor) {
      <div class="nf-edge-labels">
        <!-- It has no type, so the styles of the app for text fields do not reach it. -->
        <input
          #labelInput
          class="nf-edge-label-input"
          autocomplete="off"
          [attr.aria-label]="t.edgeLabelFields[editor.field]"
          [style.transform]="editor.transform"
          [value]="editor.text"
          [size]="inputSize(labelInput.value || editor.text)"
          data-nf-nodrag="true"
          (input)="labelInput.size = inputSize(labelInput.value)"
          (keydown)="onEditorKeyDown($event, labelInput.value)"
          (blur)="store.finishEdgeLabelEdit(labelInput.value)"
          (pointerdown)="$event.stopPropagation()"
          (dblclick)="$event.stopPropagation()"
        />
      </div>
    }
  `,
})
export class NFlowEdgeLayerComponent {
  protected readonly store = inject(NFlowStore);
  protected readonly t = injectNFlowMessages();
  protected readonly format = injectNFlowFormat();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly edgeClick = output<{ edge: NFlowEdge; event: PointerEvent }>();

  /** With the shared canvas, only the selected edges need their own elements. */
  protected readonly svgEdges = computed(() =>
    this.store.canvasEdgeLayer()
      ? this.store.resolvedEdges().filter((item) => item.selected)
      : this.store.resolvedEdges(),
  );

  private client: NFlowPoint = { x: 0, y: 0 };
  private readonly autoPan = new NFlowAutoPan(this.store, () =>
    this.followPointer(),
  );
  private reconnectPointerId: number | null = null;
  /** A part of an edge that the pointer has taken. */
  private partDrag: {
    pointerId: number;
    edgeId: string;
    kind: NFlowEdgePart['kind'];
    index: number;
    path: string;
    /** Corners of the line before the drag. */
    route?: readonly NFlowPoint[];
    horizontal: boolean;
    from: NFlowPoint;
    client: NFlowPoint;
    /** Distance from the pointer to the middle of the part. */
    offset: NFlowPoint;
    moved: boolean;
  } | null = null;

  protected readonly markerShape = getMarkerShape;
  protected readonly endLabels = [
    { field: 'startLabel', place: 'startLabelPlace' },
    { field: 'endLabel', place: 'endLabelPlace' },
  ] as const;

  private readonly labelInput =
    viewChild<ElementRef<HTMLInputElement>>('labelInput');

  /** Edge and text that the field edits. It does not change with each letter. */
  protected readonly labelEditor = computed(() => {
    const editing = this.store.editingEdgeLabel();
    const item =
      editing &&
      this.store.resolvedEdges().find((e) => e.edge.id === editing.edgeId);
    if (!editing || !item) {
      return null;
    }
    const { field } = editing;
    const place =
      field === 'startLabel'
        ? item.startLabelPlace
        : field === 'endLabel'
          ? item.endLabelPlace
          : null;
    return {
      field,
      text: item.edge[field] ?? '',
      transform: place
        ? this.endLabelTransform(place)
        : `translate(-50%, -50%) translate3d(${item.labelX}px, ${item.labelY}px, 0)`,
    };
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.autoPan.stop());
    effect(() => {
      const input = this.labelInput()?.nativeElement;
      input?.focus({ preventScroll: true });
      input?.select();
    });
  }

  /** The gap in the units of the view box, which is 14 by 16. */
  protected markerOffset(marker: NFlowResolvedMarker): number {
    return marker.gap / Math.min(marker.width / 14, marker.height / 16);
  }

  /** Where the dashes of an animated line end, so each turn joins the next one. */
  protected dashEnd(dashes: readonly number[]): string | null {
    // A list with an odd length goes twice before it repeats.
    const period =
      dashes.reduce((sum, n) => sum + n, 0) * (dashes.length % 2 ? 2 : 1);
    return period > 0
      ? `${-period * Math.max(1, Math.round(22 / period))}px`
      : null;
  }

  protected endLabelTransform(place: NFlowEndLabelPlace): string {
    const x = place.alignX === 'left' ? '0' : '-100%';
    const y = place.alignY === 'top' ? '0' : '-100%';
    return `translate(${x}, ${y}) translate3d(${place.x}px, ${place.y}px, 0)`;
  }

  protected inputSize(text: string): number {
    return Math.min(40, Math.max(6, text.length + 1));
  }

  protected isActive(edgeId: string, part: NFlowEdgePart): boolean {
    const active = this.store.activeEdgePart();
    return (
      active?.edgeId === edgeId &&
      active.kind === part.kind &&
      active.index === part.index
    );
  }

  protected isActiveLabel(edgeId: string, field: NFlowEdgeLabelField): boolean {
    const active = this.store.activeEdgePart();
    return active?.edgeId === edgeId && active.kind === field;
  }

  protected isEditing(edgeId: string, field: NFlowEdgeLabelField): boolean {
    const editing = this.store.editingEdgeLabel();
    return editing?.edgeId === edgeId && editing.field === field;
  }

  /** Points of the ends of an edge that the handles of its nodes do not cover. */
  protected reconnectGrips(item: NFlowResolvedEdge): {
    source: NFlowPoint;
    target: NFlowPoint;
  } {
    const { start, end } = getPathDirections(item.path);
    const length = Math.hypot(
      item.targetX - item.sourceX,
      item.targetY - item.sourceY,
    );
    const offset = Math.min(RECONNECT_OFFSET, length / 3);
    return {
      source: {
        x: item.sourceX - start.x * offset,
        y: item.sourceY - start.y * offset,
      },
      target: {
        x: item.targetX - end.x * offset,
        y: item.targetY - end.y * offset,
      },
    };
  }

  private followPointer(): void {
    const point = this.store.screenToFlowPosition(this.client);
    if (this.partDrag) {
      this.movePart(point);
    } else if (this.reconnectPointerId !== null) {
      this.store.updateConnection(point);
    }
  }

  protected onPayloadChipClick(event: Event, edgeId: string): void {
    event.stopPropagation();
    this.store.inspectEdge(edgeId);
  }

  protected onLabelClick(event: MouseEvent, edge: NFlowEdge): void {
    event.stopPropagation();
    const additive = event.shiftKey || event.metaKey || event.ctrlKey;
    this.store.selectEdge(edge.id, additive);
    // Browsers send a click as a pointer event.
    this.edgeClick.emit({ edge, event: event as PointerEvent });
  }

  protected onEdgePointerDown(event: PointerEvent, edge: NFlowEdge): void {
    if (event.button !== 0) {
      return;
    }
    event.stopPropagation();
    const additive = event.shiftKey || event.metaKey || event.ctrlKey;
    this.store.selectEdge(edge.id, additive);
    this.edgeClick.emit({ edge, event });
  }

  protected onEdgeDoubleClick(event: MouseEvent, edge: NFlowEdge): void {
    if (!this.store.editableWaypoints() || !this.store.interactive()) {
      return;
    }
    event.stopPropagation();
    const flowPt = this.store.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    this.store.addEdgeWaypoint(edge.id, flowPt);
  }

  protected onTouchMove(event: TouchEvent): void {
    if (this.partDrag || this.reconnectPointerId !== null) keepTouch(event);
  }

  protected onLabelDown(event: PointerEvent, item: NFlowResolvedEdge): void {
    event.stopPropagation();
    const { labelX: x, labelY: y } = item;
    if (this.store.editableLabels() && this.store.isSelectable(item.edge)) {
      this.startPartDrag(event, item, {
        kind: 'label',
        index: 0,
        x,
        y,
        horizontal: false,
      });
    }
  }

  protected onLabelDoubleClick(
    event: MouseEvent,
    edge: NFlowEdge,
    field: NFlowEdgeLabelField,
  ): void {
    event.stopPropagation();
    this.store.startEdgeLabelEdit(edge.id, field);
  }

  protected onEditorKeyDown(event: KeyboardEvent, text: string): void {
    // The Enter that accepts a word in Japanese, for example, does not save.
    if (event.isComposing || (event.key !== 'Enter' && event.key !== 'Escape')) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.store.finishEdgeLabelEdit(event.key === 'Enter' ? text : null);
    focusCanvas(this.host.nativeElement);
  }

  protected onPartDown(
    event: PointerEvent,
    item: NFlowResolvedEdge,
    part: NFlowEdgePart,
  ): void {
    if (event.button !== 0) {
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    this.startPartDrag(event, item, part);
  }

  private startPartDrag(
    event: PointerEvent,
    item: NFlowResolvedEdge,
    part: NFlowEdgePart,
  ): void {
    if (event.button !== 0 || !this.store.interactive() || this.partDrag) {
      return;
    }
    const element = event.currentTarget as HTMLElement;
    element.setPointerCapture?.(event.pointerId);
    // The element can go away while it is dragged, and a touch still goes to it.
    element.addEventListener('touchmove', keepTouch, { passive: false });
    const client = { x: event.clientX, y: event.clientY };
    const from = this.store.screenToFlowPosition(client);
    this.client = client;
    this.partDrag = {
      pointerId: event.pointerId,
      edgeId: item.edge.id,
      kind: part.kind,
      index: part.index,
      path: item.path,
      route: item.points,
      horizontal: part.horizontal,
      from,
      client,
      offset: { x: part.x - from.x, y: part.y - from.y },
      moved: false,
    };
  }

  private movePart(pointer: NFlowPoint): void {
    const drag = this.partDrag;
    if (!drag) {
      return;
    }
    const point = {
      x: pointer.x + drag.offset.x,
      y: pointer.y + drag.offset.y,
    };
    if (drag.kind === 'segment') {
      this.store.moveEdgeSegment(
        drag.edgeId,
        drag.index,
        drag.horizontal ? pointer.y - drag.from.y : pointer.x - drag.from.x,
        drag.route,
      );
    } else if (drag.kind === 'label') {
      this.store.moveEdgeLabel(
        drag.edgeId,
        getClosestPathPosition(drag.path, point),
      );
    } else {
      this.store.moveEdgeWaypoint(drag.edgeId, drag.index, point);
    }
  }

  private finishPartDrag(): void {
    const drag = this.partDrag;
    if (!drag) {
      return;
    }
    this.partDrag = null;
    this.autoPan.stop();
    if (drag.moved) {
      this.store.endGesture();
      this.releasePointer(drag.pointerId);
    }
  }

  protected onWaypointRemove(
    event: MouseEvent,
    edgeId: string,
    index: number,
  ): void {
    event.stopPropagation();
    this.store.removeEdgeWaypoint(edgeId, index);
  }

  protected onEdgePointerLeave(edgeId: string): void {
    if (this.store.hoveredEdgeId() === edgeId) {
      this.store.hoverEdge(null);
    }
  }

  protected onReconnectDown(
    event: PointerEvent,
    edgeId: string,
    end: 'source' | 'target',
  ): void {
    if (event.button !== 0 || !this.store.interactive()) {
      return;
    }
    event.stopPropagation();
    event.preventDefault();

    this.reconnectPointerId = event.pointerId;
    // The edge goes away while it is dragged, so the layer keeps the pointer.
    // A touch still goes to the element where it started.
    (event.currentTarget as SVGElement).addEventListener(
      'touchmove',
      keepTouch,
      { passive: false },
    );
    this.host.nativeElement.setPointerCapture?.(event.pointerId);

    this.store.startEdgeReconnect(edgeId, end);
    this.client = { x: event.clientX, y: event.clientY };
    this.followPointer();
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.partDrag;
    if (drag?.pointerId === event.pointerId) {
      const { clientX: x, clientY: y } = event;
      if (!drag.moved) {
        const distance = Math.hypot(x - drag.client.x, y - drag.client.y);
        if (distance < DRAG_THRESHOLD) {
          return;
        }
        drag.moved = true;
        this.store.clearActiveEdgePart();
        this.host.nativeElement.setPointerCapture?.(event.pointerId);
        if (!this.store.edgeParts().has(drag.edgeId)) {
          this.store.selectEdge(drag.edgeId);
        }
        this.store.startGesture(() => this.finishPartDrag());
        if (drag.kind === 'gap') {
          this.store.insertEdgeWaypoint(drag.edgeId, drag.index, drag.from);
          drag.kind = 'point';
        }
      }
    } else if (this.reconnectPointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    this.client = { x: event.clientX, y: event.clientY };
    this.followPointer();
    this.autoPan.move(this.client);
  }

  protected onPointerUp(event: PointerEvent): void {
    const drag = this.partDrag;
    if (drag?.pointerId === event.pointerId) {
      event.stopPropagation();
      this.finishPartDrag();
      if (!drag.moved) {
        this.onPartClick(drag.edgeId, drag.kind, drag.index);
      }
      return;
    }
    if (this.reconnectPointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    this.releaseReconnect(event.pointerId);
    this.store.completeConnection();
  }

  /** The arrow keys move the part after a click on it. */
  private onPartClick(
    edgeId: string,
    kind: NFlowEdgePart['kind'],
    index: number,
  ): void {
    const find = (k: NFlowEdgePart['kind']) =>
      this.store
        .edgeParts()
        .get(edgeId)
        ?.find((part) => part.kind === k && part.index === index);
    let part = find(kind);
    if (!part || kind === 'label') {
      return;
    }
    if (kind === 'gap') {
      this.store.addEdgeWaypoint(edgeId, part, index);
      part = find('point');
    }
    focusCanvas(this.host.nativeElement);
    if (part) {
      this.store.activateEdgePart(edgeId, part);
    }
  }

  protected onPointerCancel(event: PointerEvent): void {
    if (this.partDrag?.pointerId === event.pointerId) {
      if (!this.store.cancelGesture()) {
        this.finishPartDrag();
      }
      return;
    }
    if (this.reconnectPointerId !== event.pointerId) {
      return;
    }
    this.releaseReconnect(event.pointerId);
    this.store.cancelConnection();
  }

  private releaseReconnect(pointerId: number): void {
    this.autoPan.stop();
    this.reconnectPointerId = null;
    this.releasePointer(pointerId);
  }

  private releasePointer(pointerId: number): void {
    try {
      this.host.nativeElement.releasePointerCapture?.(pointerId);
    } catch {
      // Capture may already have been released.
    }
  }
}
