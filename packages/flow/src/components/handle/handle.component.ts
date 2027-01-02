import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import type {
  NFlowHandleType,
  NFlowPosition,
  NFlowPoint,
} from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import { N_FLOW_NODE_HOST } from '../../tokens.js';
import { NFlowAutoPan } from '../../utils/auto-pan.js';
import { keepTouch } from '../../utils/touch.js';

/** Registers a connection endpoint on the containing node. */
@Component({
  selector: 'n-flow-handle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-handle',
    '[style.left.px]': 'anchor()?.x ?? null',
    '[style.top.px]': 'anchor()?.y ?? null',
    '[style.transform]': 'anchor() ? "translate(-50%, -50%)" : null',
    '[class.nf-handle--source]': 'type() === "source"',
    '[class.nf-handle--target]': 'type() === "target"',
    '[class.nf-handle--top]': 'position() === "top"',
    '[class.nf-handle--right]': 'position() === "right"',
    '[class.nf-handle--bottom]': 'position() === "bottom"',
    '[class.nf-handle--left]': 'position() === "left"',
    '[class.nf-handle--connectable]':
      'isConnectable() && !isFull() && store.interactive()',
    '[class.nf-handle--full]': 'isFull()',
    '[class.nf-handle--connecting-origin]': 'isConnectionOrigin()',
    '[class.nf-handle--magnetic-valid]': 'magneticStatus() === "valid"',
    '[class.nf-handle--magnetic-invalid]': 'magneticStatus() === "invalid"',
    '[attr.data-handle-id]': 'id() ?? null',
    '[attr.data-handle-type]': 'type()',
    '[attr.data-handle-position]': 'position()',
    '[attr.data-port-type]': 'portType() ?? null',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.title]': 'tooltipTitle()',
    'data-nf-nodrag': 'true',
    // The keyboard connects from the canvas, so this is not a control for it.
    role: 'img',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(touchmove)': 'onTouchMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerCancel($event)',
  },
  template: `
    <span class="nf-handle__dot" aria-hidden="true"></span>
    @if (magneticStatus() !== null) {
      <span class="nf-handle__halo" aria-hidden="true"></span>
    }
  `,
})
export class NFlowHandleComponent {
  protected readonly store = inject(NFlowStore);
  private readonly t = injectNFlowMessages();
  private readonly nodeHost = inject(N_FLOW_NODE_HOST, { optional: true });
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  /** Optional center in local node coordinates, overriding the default side alignment. */
  readonly anchor = input<NFlowPoint>();
  /** Identifies this handle as a connection source or target. */
  readonly type = input.required<NFlowHandleType>();
  /** Side of the node where the handle is anchored. */
  readonly position = input<NFlowPosition>('right');
  /** Identifier used by edges to distinguish handles on the same node. */
  readonly id = input<string | null>(null);
  /** Semantic payload type used to check compatibility with other ports. */
  readonly portType = input<string | undefined>(undefined);
  /** Allows this endpoint to participate in interactive connections. */
  readonly isConnectable = input(true, { transform: booleanAttribute });
  /** Most edges that people can put in this handle. Without it there is no limit. */
  readonly maxConnections = input<number | undefined, unknown>(undefined, {
    transform: (value) =>
      value === undefined || value === null || value === ''
        ? undefined
        : numberAttribute(value, 0),
  });
  /** Human-readable name for the handle tooltip and accessible label. */
  readonly label = input<string | undefined>(undefined);

  protected readonly tooltipTitle = computed(() => {
    const lbl = this.label();
    const pt = this.portType();
    if (lbl && pt) {
      return `${lbl} (${pt})`;
    }
    return lbl ?? (pt ? this.t.port(pt) : null);
  });

  private activePointerId: number | null = null;
  private client: NFlowPoint = { x: 0, y: 0 };
  private readonly autoPan = new NFlowAutoPan(this.store, () =>
    this.store.updateConnection(this.store.screenToFlowPosition(this.client)),
  );
  private lastRegistration: {
    nodeId: string;
    type: NFlowHandleType;
    id: string | null;
  } | null = null;

  protected readonly ariaLabel = computed(() => {
    const custom = this.label();
    if (custom) {
      return custom;
    }
    return this.type() === 'source'
      ? this.t.sourceHandle(this.id())
      : this.t.targetHandle(this.id());
  });

  protected readonly isFull = computed(() => {
    const nodeId = this.nodeHost?.nodeId;
    return (
      this.maxConnections() !== undefined &&
      !!nodeId &&
      this.store.isHandleFull(nodeId, this.type(), this.id() ?? null)
    );
  });

  protected readonly isConnectionOrigin = computed(() => {
    const state = this.store.connectionState();
    const nodeId = this.nodeHost?.nodeId;
    if (!state || !nodeId) {
      return false;
    }
    return (
      state.fromNodeId === nodeId &&
      state.fromHandleType === this.type() &&
      state.fromHandleId === (this.id() ?? null)
    );
  });

  protected readonly magneticStatus = computed<'valid' | 'invalid' | null>(
    () => {
      const snap = this.store.connectionState()?.snapTarget;
      const nodeId = this.nodeHost?.nodeId;
      if (!snap || !nodeId) {
        return null;
      }
      const isMatch =
        snap.nodeId === nodeId &&
        snap.handleType === this.type() &&
        snap.handleId === (this.id() ?? null);
      if (!isMatch) {
        return null;
      }
      return snap.valid ? 'valid' : 'invalid';
    },
  );

  constructor() {
    afterNextRender(() => {
      this.measureAndRegister();
    });

    effect(() => {
      // Re-measure whenever handle inputs or parent node layout change
      this.type();
      this.position();
      this.anchor();
      this.id();
      this.portType();
      this.isConnectable();
      this.maxConnections();
      this.nodeHost?.layoutVersion();

      if (isPlatformBrowser(this.platformId)) {
        queueMicrotask(() => this.measureAndRegister());
      }
    });

    this.destroyRef.onDestroy(() => {
      this.autoPan.stop();
      if (this.lastRegistration) {
        this.store.unregisterHandle(
          this.lastRegistration.nodeId,
          this.lastRegistration.type,
          this.lastRegistration.id,
        );
      }
    });
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 || !this.store.interactive() || !this.isConnectable()) {
      return;
    }
    const nodeId = this.nodeHost?.nodeId;
    if (!nodeId) {
      return;
    }

    event.stopPropagation();
    event.preventDefault();

    this.measureAndRegister();
    this.activePointerId = event.pointerId;
    this.elementRef.nativeElement.setPointerCapture?.(event.pointerId);

    this.store.startConnection(
      nodeId,
      this.id() ?? null,
      this.type(),
      this.position(),
      this.portType(),
    );
    const flowPoint = this.store.screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
    this.store.updateConnection(flowPoint);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    this.client = { x: event.clientX, y: event.clientY };
    this.store.updateConnection(this.store.screenToFlowPosition(this.client));
    this.autoPan.move(this.client);
  }

  protected onTouchMove(event: TouchEvent): void {
    if (this.activePointerId !== null) keepTouch(event);
  }

  protected onPointerUp(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }
    event.stopPropagation();
    this.releasePointer(event.pointerId);
    this.store.completeConnection({ x: event.clientX, y: event.clientY });
  }

  protected onPointerCancel(event: PointerEvent): void {
    if (this.activePointerId !== event.pointerId) {
      return;
    }
    this.releasePointer(event.pointerId);
    this.store.cancelConnection();
  }

  private releasePointer(pointerId: number): void {
    this.autoPan.stop();
    this.activePointerId = null;
    try {
      this.elementRef.nativeElement.releasePointerCapture?.(pointerId);
    } catch {
      // Pointer capture may already have been released by the browser.
    }
  }

  private measureAndRegister(): void {
    if (!isPlatformBrowser(this.platformId) || !this.nodeHost) {
      return;
    }

    const nodeEl = this.nodeHost.elementRef.nativeElement;
    const handleEl = this.elementRef.nativeElement;
    const nodeRect = nodeEl.getBoundingClientRect();
    const handleRect = handleEl.getBoundingClientRect();
    if (nodeRect.width <= 0 || nodeRect.height <= 0) {
      return;
    }

    const zoom = this.store.viewport().zoom || 1;
    const nextNodeId = this.nodeHost.nodeId;
    const nextType = this.type();
    const nextId = this.id() ?? null;

    if (
      this.lastRegistration &&
      (this.lastRegistration.nodeId !== nextNodeId ||
        this.lastRegistration.type !== nextType ||
        this.lastRegistration.id !== nextId)
    ) {
      this.store.unregisterHandle(
        this.lastRegistration.nodeId,
        this.lastRegistration.type,
        this.lastRegistration.id,
      );
    }

    this.lastRegistration = {
      nodeId: nextNodeId,
      type: nextType,
      id: nextId,
    };

    this.store.registerHandle({
      id: nextId,
      nodeId: nextNodeId,
      type: nextType,
      position: this.position(),
      portType: this.portType(),
      x: (handleRect.left - nodeRect.left) / zoom,
      y: (handleRect.top - nodeRect.top) / zoom,
      width: handleRect.width / zoom,
      height: handleRect.height / zoom,
      isConnectable: this.isConnectable(),
      maxConnections: this.maxConnections(),
    });
  }
}
