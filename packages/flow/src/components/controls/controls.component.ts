import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import type { NFlowPanelPosition } from '@neuralangular/angular-flow/core';

import { shortcutsOf, type NFlowCommandId } from '../../commands/commands.js';
import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import { NFlowLayoutMenuComponent } from '../layout-menu/layout-menu.component.js';
import { moveToolbarFocus } from '../../utils/focus.js';
import { formatShortcut } from '../../utils/shortcut.js';

/**
 * Displays viewport, layout and editing controls for the enclosing flow. What
 * is inside, such as `<n-flow-export>` or your own buttons, goes at the end.
 */
@Component({
  selector: 'n-flow-controls',
  imports: [NFlowLayoutMenuComponent],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-controls',
    '[class]': '"nf-controls nf-panel--" + position()',
    'data-nf-nodrag': 'true',
    role: 'toolbar',
    '[attr.aria-label]': 't.controls',
    '(pointerdown)': '$event.stopPropagation()',
    '(keydown)': 'moveFocus($event)',
  },
  template: `
    @if (showZoom()) {
      <button
        type="button"
        class="nf-controls__btn"
        [title]="t.zoomIn"
        [attr.aria-label]="t.zoomIn"
        [attr.aria-disabled]="isMaxZoom() || null"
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

      <button
        type="button"
        class="nf-controls__btn nf-controls__zoom-readout"
        [title]="t.resetZoom"
        [attr.aria-label]="zoomPercent() + '%, ' + t.resetZoom"
        (click)="store.zoomTo(1)"
      >
        {{ zoomPercent() }}%
      </button>

      <button
        type="button"
        class="nf-controls__btn"
        [title]="t.zoomOut"
        [attr.aria-label]="t.zoomOut"
        [attr.aria-disabled]="isMinZoom() || null"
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
        [title]="t.fitView"
        [attr.aria-label]="t.fitView"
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

    @if (showHistory()) {
      <span class="nf-controls__divider" aria-hidden="true"></span>
      <button
        type="button"
        class="nf-controls__btn"
        [title]="withKeys('undo', t.undo)"
        [attr.aria-label]="t.undo"
        [attr.aria-disabled]="!canUndo() || null"
        (click)="canUndo() && store.undo()"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M5 4L2.5 6.5L5 9M3 6.5h6.5a3.5 3.5 0 1 1 0 7H7"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      <button
        type="button"
        class="nf-controls__btn"
        [title]="withKeys('redo', t.redo)"
        [attr.aria-label]="t.redo"
        [attr.aria-disabled]="!canRedo() || null"
        (click)="canRedo() && store.redo()"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path
            d="M11 4l2.5 2.5L11 9M13 6.5H6.5a3.5 3.5 0 1 0 0 7H9"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    }

    @if (showLayout()) {
      <n-flow-layout-menu />
    }

    @if (showInteractive()) {
      <button
        type="button"
        class="nf-controls__btn"
        [class.nf-controls__btn--active]="!store.interactive()"
        [title]="store.interactive() ? t.lockCanvas : t.unlockCanvas"
        [attr.aria-label]="store.interactive() ? t.lockCanvas : t.unlockCanvas"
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

    <ng-content />
  `,
})
export class NFlowControlsComponent {
  protected readonly store = inject(NFlowStore);
  protected readonly t = injectNFlowMessages();
  protected readonly moveFocus = moveToolbarFocus;

  /** Anchor point for this panel within the viewport. */
  readonly position = input<NFlowPanelPosition>('bottom-left');
  /** Shows the zoom-in and zoom-out buttons. */
  readonly showZoom = input(true, { transform: booleanAttribute });
  /** Shows the button that fits all nodes into the viewport. */
  readonly showFitView = input(true, { transform: booleanAttribute });
  /** Shows undo and redo controls. */
  readonly showHistory = input(true, { transform: booleanAttribute });
  /** Shows the button that arranges the graph. It has a menu if the flow has `layouts`. */
  readonly showLayout = input(true, { transform: booleanAttribute });
  /** Shows the control for toggling canvas interaction. */
  readonly showInteractive = input(true, { transform: booleanAttribute });

  protected withKeys(id: NFlowCommandId, label: string): string {
    const command = this.store.commands().find((item) => item.id === id);
    const [first] = command ? shortcutsOf(command) : [];
    return first ? `${label} (${formatShortcut(first)})` : label;
  }

  protected readonly zoomPercent = computed(() =>
    Math.round(this.store.viewport().zoom * 100),
  );

  protected readonly canUndo = computed(
    () => this.store.interactive() && this.store.canUndo(),
  );

  protected readonly canRedo = computed(
    () => this.store.interactive() && this.store.canRedo(),
  );

  protected readonly isMaxZoom = computed(
    () => this.store.viewport().zoom >= this.store.maxZoom() - 0.001,
  );

  protected readonly isMinZoom = computed(
    () => this.store.viewport().zoom <= this.store.minZoom() + 0.001,
  );
}
