import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import type { NFlowEdge } from '@neuralangular/angular-flow/core';

import { NFlowStore } from '../../store/flow.store.js';

@Component({
  selector: 'n-flow-edge-layer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-edge-layer',
  },
  template: `
    <svg
      class="nf-edges-svg"
      width="1"
      height="1"
      aria-label="Workflow connections"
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

      @for (item of store.resolvedEdges(); track item.edge.id) {
        <g
          class="nf-edge"
          [class.nf-edge--selected]="item.selected"
          [class.nf-edge--hovered]="item.hovered"
          [class.nf-edge--animated]="
            item.animation === 'dash' || item.animation === 'both'
          "
          [attr.data-edge-id]="item.edge.id"
          [attr.aria-label]="item.edge.ariaLabel ?? item.edge.label ?? item.edge.id"
          (pointerdown)="onEdgePointerDown($event, item.edge)"
          (pointerenter)="store.hoveredEdgeId.set(item.edge.id)"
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

          <!-- Draggable Edge Reconnect Anchors when selected or hovered -->
          @if (
            store.reconnectableEdges() &&
            store.interactive() &&
            (item.selected || item.hovered)
          ) {
            <circle
              class="nf-edge__reconnect-handle"
              [attr.cx]="item.sourceX"
              [attr.cy]="item.sourceY"
              r="7"
              data-nf-nodrag="true"
              (pointerdown)="onReconnectDown($event, item.edge.id, 'source')"
              (pointermove)="onReconnectMove($event)"
              (pointerup)="onReconnectUp($event)"
              (pointercancel)="onReconnectCancel($event)"
            >
              <title>Drag to reconnect edge source</title>
            </circle>
            <circle
              class="nf-edge__reconnect-handle"
              [attr.cx]="item.targetX"
              [attr.cy]="item.targetY"
              r="7"
              data-nf-nodrag="true"
              (pointerdown)="onReconnectDown($event, item.edge.id, 'target')"
              (pointermove)="onReconnectMove($event)"
              (pointerup)="onReconnectUp($event)"
              (pointercancel)="onReconnectCancel($event)"
            >
              <title>Drag to reconnect edge target</title>
            </circle>
          }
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

    <!-- Crisp HTML overlay for edge labels -->
    <div class="nf-edge-labels" aria-hidden="false">
      @for (item of store.resolvedEdges(); track item.edge.id) {
        @if (item.edge.label) {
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
            (pointerdown)="onEdgePointerDown($event, item.edge)"
          >
            {{ item.edge.label }}
          </button>
        }
      }
    </div>
  `,
})
export class NFlowEdgeLayerComponent {
  protected readonly store = inject(NFlowStore);
  readonly edgeClick = output<{ edge: NFlowEdge; event: PointerEvent }>();

  private reconnectPointerId: number | null = null;
  private reconnectTargetEl: Element | null = null;

  protected onEdgePointerDown(event: PointerEvent, edge: NFlowEdge): void {
    if (event.button !== 0) {
      return;
    }
    event.stopPropagation();
    const additive = event.shiftKey || event.metaKey || event.ctrlKey;
    this.store.selectEdge(edge.id, additive);
    this.edgeClick.emit({ edge, event });
  }

  protected onEdgePointerLeave(edgeId: string): void {
    if (this.store.hoveredEdgeId() === edgeId) {
      this.store.hoveredEdgeId.set(null);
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
    this.reconnectTargetEl = event.currentTarget as Element;
    (this.reconnectTargetEl as HTMLElement).setPointerCapture?.(event.pointerId);

    this.store.startEdgeReconnect(edgeId, end);
    const flowPoint = this.store.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    this.store.updateConnection(flowPoint);
  }

  protected onReconnectMove(event: PointerEvent): void {
    if (this.reconnectPointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    const flowPoint = this.store.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    this.store.updateConnection(flowPoint);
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
    const el = this.reconnectTargetEl;
    this.reconnectPointerId = null;
    this.reconnectTargetEl = null;
    try {
      (el as HTMLElement | null)?.releasePointerCapture?.(pointerId);
    } catch {
      // Capture may already have been released.
    }
  }
}
