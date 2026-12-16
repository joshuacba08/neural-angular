import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import type { NFlowPanelPosition } from '@neuralangular/angular-flow/core';

import { NFlowStore } from '../../store/flow.store.js';

@Component({
  selector: 'n-flow-controls',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-controls',
    '[class]': '"nf-controls nf-panel--" + position()',
    'data-nf-nodrag': 'true',
    role: 'toolbar',
    'aria-label': 'Canvas controls',
    '(pointerdown)': '$event.stopPropagation()',
  },
  template: `
    @if (showZoom()) {
      <button
        type="button"
        class="nf-controls__btn"
        title="Zoom in"
        aria-label="Zoom in"
        [disabled]="isMaxZoom()"
        (click)="store.zoomIn()"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M8 3v10M3 8h10"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        </svg>
      </button>

      <span class="nf-controls__zoom-readout" aria-live="polite">
        {{ zoomPercent() }}%
      </span>

      <button
        type="button"
        class="nf-controls__btn"
        title="Zoom out"
        aria-label="Zoom out"
        [disabled]="isMinZoom()"
        (click)="store.zoomOut()"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M3 8h10"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        </svg>
      </button>
    }

    @if (showFitView()) {
      <button
        type="button"
        class="nf-controls__btn"
        title="Fit view"
        aria-label="Fit view"
        (click)="store.fitView()"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    }

    @if (showInteractive()) {
      <button
        type="button"
        class="nf-controls__btn"
        [class.nf-controls__btn--active]="!store.interactive()"
        [attr.title]="store.interactive() ? 'Lock canvas' : 'Unlock canvas'"
        [attr.aria-label]="store.interactive() ? 'Lock canvas' : 'Unlock canvas'"
        [attr.aria-pressed]="!store.interactive()"
        (click)="store.toggleInteractive()"
      >
        @if (store.interactive()) {
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <rect
              x="3.5"
              y="7"
              width="9"
              height="6.5"
              rx="1.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
            />
            <path
              d="M5.5 7V5a2.5 2.5 0 0 1 4.6-1.35"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
        } @else {
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <rect
              x="3.5"
              y="7"
              width="9"
              height="6.5"
              rx="1.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
            />
            <path
              d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          </svg>
        }
      </button>
    }
  `,
})
export class NFlowControlsComponent {
  protected readonly store = inject(NFlowStore);

  readonly position = input<NFlowPanelPosition>('bottom-left');
  readonly showZoom = input(true, { transform: booleanAttribute });
  readonly showFitView = input(true, { transform: booleanAttribute });
  readonly showInteractive = input(true, { transform: booleanAttribute });

  protected readonly zoomPercent = computed(() =>
    Math.round(this.store.viewport().zoom * 100),
  );

  protected readonly isMaxZoom = computed(
    () => this.store.viewport().zoom >= this.store.maxZoom() - 0.001,
  );

  protected readonly isMinZoom = computed(
    () => this.store.viewport().zoom <= this.store.minZoom() + 0.001,
  );
}
