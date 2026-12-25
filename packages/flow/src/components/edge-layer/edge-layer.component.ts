import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  output,
} from '@angular/core';
import type { NFlowEdge, NFlowPoint } from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import {
  NFlowStore,
  type NFlowResolvedEdge,
} from '../../store/flow.store.js';
import { NFlowAutoPan } from '../../utils/auto-pan.js';
import { injectNFlowFormat } from '../../utils/format.js';
import { getPathDirections } from '../../utils/path.js';
import { keepTouch } from '../../utils/touch.js';

/** Distance from a node to the grip that reconnects an edge, past its handle. */
const RECONNECT_OFFSET = 18;

@Component({
  selector: 'n-flow-edge-layer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-edge-layer',
    '(touchmove)': 'onTouchMove($event)',
    '(pointermove)': 'onReconnectMove($event)',
    '(pointerup)': 'onReconnectUp($event)',
    '(pointercancel)': 'onReconnectCancel($event)',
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
            refX="0"
            refY="0"
            orient="auto-start-reverse"
            markerUnits="userSpaceOnUse"
          >
            @if (marker.type === 'arrowclosed') {
              <polyline
                points="-10,-5 0,0 -10,5 -10,-5"
                [attr.fill]="marker.color"
                [attr.stroke]="marker.color"
                stroke-width="1"
                stroke-linejoin="round"
              />
            } @else {
              <polyline
                points="-10,-5 0,0 -10,5"
                fill="none"
                [attr.stroke]="marker.color"
                [attr.stroke-width]="marker.strokeWidth"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            }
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

          <!-- Draggable Waypoint Handles & Add-Waypoint Midpoint when selected -->
          @if (
            store.editableWaypoints() &&
            store.interactive() &&
            item.selected
          ) {
            @for (wp of item.waypoints; track $index) {
              <circle
                class="nf-edge__waypoint"
                [attr.cx]="wp.x"
                [attr.cy]="wp.y"
                r="6.5"
                data-nf-nodrag="true"
                (pointerdown)="onWaypointDown($event, item.edge.id, $index)"
                (pointermove)="onWaypointMove($event)"
                (pointerup)="onWaypointUp($event)"
                (pointercancel)="onWaypointUp($event)"
                (dblclick)="onWaypointRemove($event, item.edge.id, $index)"
              >
                <title>{{ t.moveWaypoint }}</title>
              </circle>
            }

            @if (item.waypoints.length === 0) {
              <g
                class="nf-edge__add-waypoint"
                [attr.transform]="'translate(' + item.labelX + ',' + item.labelY + ')'"
                data-nf-nodrag="true"
                (pointerdown)="onAddMidpointWaypoint($event, item.edge.id, item.labelX, item.labelY)"
              >
                <circle r="8" class="nf-edge__add-waypoint-bg" />
                <path d="M-3.5 0h7M0 -3.5v7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                <title>{{ t.addWaypoint }}</title>
              </g>
            }
          }

          <!-- Draggable Edge Reconnect Anchors when selected or hovered -->
          @if (
            store.reconnectableEdges() &&
            store.interactive() &&
            (item.selected || item.hovered)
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
          } @else if (item.edge.label) {
            <button
              type="button"
              class="nf-edge-label"
              [class.nf-edge-label--selected]="item.selected"
              [style.transform]="
                'translate(-50%, -50%) translate3d(' +
                item.labelX +
                'px, ' +
                item.labelY +
                'px, 0)'
              "
              data-nf-nodrag="true"
              [attr.aria-pressed]="item.selected"
              (pointerdown)="$event.stopPropagation()"
              (click)="onLabelClick($event, item.edge)"
              (dblclick)="onEdgeDoubleClick($event, item.edge)"
              (pointerenter)="store.hoverEdge(item.edge.id)"
              (pointerleave)="onEdgePointerLeave(item.edge.id)"
            >
              {{ item.edge.label }}
            </button>
          }
        }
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
  private waypointDrag: {
    pointerId: number;
    edgeId: string;
    index: number;
    el: Element;
    moved: boolean;
  } | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.autoPan.stop());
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
    if (this.waypointDrag) {
      this.store.moveEdgeWaypoint(
        this.waypointDrag.edgeId,
        this.waypointDrag.index,
        point,
      );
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
    if (this.waypointDrag || this.reconnectPointerId !== null) keepTouch(event);
  }

  protected onAddMidpointWaypoint(
    event: PointerEvent,
    edgeId: string,
    x: number,
    y: number,
  ): void {
    if (event.button !== 0) {
      return;
    }
    event.stopPropagation();
    this.store.addEdgeWaypoint(edgeId, { x, y });
  }

  protected onWaypointDown(
    event: PointerEvent,
    edgeId: string,
    index: number,
  ): void {
    if (event.button !== 0 || !this.store.interactive()) {
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    const el = event.currentTarget as Element;
    (el as HTMLElement).setPointerCapture?.(event.pointerId);
    this.waypointDrag = {
      pointerId: event.pointerId,
      edgeId,
      index,
      el,
      moved: false,
    };
  }

  protected onWaypointMove(event: PointerEvent): void {
    if (!this.waypointDrag || this.waypointDrag.pointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    if (!this.waypointDrag.moved) {
      this.waypointDrag.moved = true;
      this.store.recordHistorySnapshot();
    }
    this.client = { x: event.clientX, y: event.clientY };
    this.followPointer();
    this.autoPan.move(this.client);
  }

  protected onWaypointUp(event: PointerEvent): void {
    if (!this.waypointDrag || this.waypointDrag.pointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    try {
      (this.waypointDrag.el as HTMLElement).releasePointerCapture?.(
        event.pointerId,
      );
    } catch {
      // Ignore if pointer capture already released.
    }
    this.autoPan.stop();
    this.waypointDrag = null;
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

  protected onReconnectMove(event: PointerEvent): void {
    if (this.reconnectPointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    this.client = { x: event.clientX, y: event.clientY };
    this.followPointer();
    this.autoPan.move(this.client);
  }

  protected onReconnectUp(event: PointerEvent): void {
    if (this.reconnectPointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    this.releaseReconnect(event.pointerId);
    this.store.completeConnection();
  }

  protected onReconnectCancel(event: PointerEvent): void {
    if (this.reconnectPointerId !== event.pointerId) {
      return;
    }
    this.releaseReconnect(event.pointerId);
    this.store.cancelConnection();
  }

  private releaseReconnect(pointerId: number): void {
    this.autoPan.stop();
    this.reconnectPointerId = null;
    try {
      this.host.nativeElement.releasePointerCapture?.(pointerId);
    } catch {
      // Capture may already have been released.
    }
  }
}
