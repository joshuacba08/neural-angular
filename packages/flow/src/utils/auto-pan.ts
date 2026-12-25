import type { NFlowPoint } from '@neuralangular/angular-flow/core';

import type { NFlowStore } from '../store/flow.store.js';

/** Distance to the side of the canvas, in pixels, where the pan starts. */
const ZONE = 36;
/** Most pixels to pan in a frame. */
const MAX_STEP = 14;

/**
 * Pans the canvas while something is dragged next to one of its sides, so it
 * can reach what is out of view.
 */
export class NFlowAutoPan {
  private frame: number | null = null;
  private client: NFlowPoint = { x: 0, y: 0 };

  constructor(
    private readonly store: NFlowStore,
    /** Called after each pan with how much it was, in screen pixels. */
    private readonly panned: (dx: number, dy: number) => void,
  ) {}

  /** Tells where the pointer is, in client coordinates. */
  move(client: NFlowPoint): void {
    this.client = client;
    if (this.frame === null && this.step()) {
      this.schedule();
    }
  }

  stop(): void {
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
      this.frame = null;
    }
  }

  private schedule(): void {
    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      const step = this.step();
      if (step) {
        this.store.panBy(step.x, step.y);
        this.panned(step.x, step.y);
        this.schedule();
      }
    });
  }

  private step(): NFlowPoint | null {
    const origin = this.store.containerOrigin();
    const size = this.store.containerSize();
    // In a small canvas everything would be next to a side.
    if (!this.store.autoPan() || Math.min(size.width, size.height) < ZONE * 4) {
      return null;
    }
    const speed = (position: number, room: number): number => {
      const before = ZONE - position;
      const after = position - (room - ZONE);
      const amount = Math.min(Math.max(before, after) / ZONE, 1);
      return amount <= 0
        ? 0
        : Math.ceil(amount * MAX_STEP) * (before > after ? 1 : -1);
    };
    const x = speed(this.client.x - origin.x, size.width);
    const y = speed(this.client.y - origin.y, size.height);
    return x || y ? { x, y } : null;
  }
}
