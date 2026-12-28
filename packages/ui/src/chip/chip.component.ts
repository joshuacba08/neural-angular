import {
  APP_ID,
  booleanAttribute,
  Component,
  inject,
  InjectionToken,
  input,
  output,
} from '@angular/core';

import { NgTemplateOutlet } from '@angular/common';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type { NChipMode, NChipSize, NChipVariant } from './chip.types.js';

const CHIP_IDS = new InjectionToken('Neural chip IDs', {
  providedIn: 'root',
  factory: () => ({ next: 0 }),
});

/** Compact element for filters and removable tags. */
@Component({
  selector: 'n-chip',
  standalone: true,
  imports: [NgTemplateOutlet, NIcon],
  template: `
    <span
      class="n-chip"
      [class.n-chip--filter]="mode() === 'filter'"
      [class.n-chip--tag]="mode() === 'tag'"
      [class.n-chip--default]="variant() === 'default'"
      [class.n-chip--primary]="variant() === 'primary'"
      [class.n-chip--secondary]="variant() === 'secondary'"
      [class.n-chip--success]="variant() === 'success'"
      [class.n-chip--warning]="variant() === 'warning'"
      [class.n-chip--danger]="variant() === 'danger'"
      [class.n-chip--sm]="size() === 'sm'"
      [class.n-chip--md]="size() === 'md'"
      [class.n-chip--selected]="selected()"
      [class.n-chip--disabled]="disabled()"
      [attr.aria-disabled]="disabled() || null"
    >
      @if (mode() === 'filter') {
        <button
          type="button"
          class="n-chip__content n-chip__toggle"
          [id]="id"
          [disabled]="disabled()"
          [attr.aria-pressed]="selected()"
          (click)="handleToggle()"
          (keydown)="handleKeydown($event)"
        >
          <ng-container [ngTemplateOutlet]="content" />
        </button>
      } @else {
        <span class="n-chip__content" [id]="id">
          <ng-container [ngTemplateOutlet]="content" />
        </span>
      }

      @if (removable()) {
        <button
          type="button"
          class="n-chip__remove"
          [id]="id + '-remove'"
          [attr.aria-label]="t.removeChip"
          [attr.aria-labelledby]="id + '-remove ' + id"
          [disabled]="disabled()"
          (click)="handleRemove()"
        >
          <n-icon name="x" size="xs" />
        </button>
      }
    </span>

    <ng-template #content><ng-content /></ng-template>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        max-width: 100%;
      }

      .n-chip {
        display: inline-flex;
        align-items: center;
        max-width: 100%;
        border: 1px solid transparent;
        border-radius: var(--n-radius-full);
        font-family: var(--n-font-body);
        font-weight: var(--n-font-weight-medium);
        letter-spacing: 0;
        white-space: nowrap;
        vertical-align: middle;
        transition:
          border-color 150ms ease,
          background 150ms ease,
          color 150ms ease,
          opacity 150ms ease,
          box-shadow 150ms ease;
      }

      /* ── Filter chips (selectable) ── */
      .n-chip--filter {
        position: relative;
        gap: 5px;
        height: 30px;
        padding: 0 14px;
        border-color: var(--n-border-1);
        background: var(--n-surface-2);
        color: var(--n-text-2);
        font-size: var(--n-font-size-12);
        cursor: pointer;
        user-select: none;
        min-height: var(--n-touch-target, auto);
      }

      .n-chip--filter.n-chip--sm {
        height: 24px;
        padding: 0 10px;
        font-size: var(--n-font-size-11);
      }

      @media (hover: hover) {
        .n-chip--filter:hover:not(.n-chip--disabled):not(.n-chip--selected) {
          border-color: transparent;
          background:
            linear-gradient(var(--n-surface-3), var(--n-surface-3)) padding-box,
            var(--n-gradient-border-primary) border-box;
        }
      }

      .n-chip--filter.n-chip--selected {
        border-color: transparent;
        background:
          linear-gradient(var(--n-surface-2), var(--n-surface-2)) padding-box,
          var(--n-gradient-border-primary) border-box;
        color: var(--n-color-primary);
      }

      /* ── Tag chips (severity + closable) ── */
      .n-chip--tag {
        gap: 6px;
        padding: 4px 12px;
        font-size: 12.5px;
        line-height: 1.2;
        cursor: default;
      }

      .n-chip--tag.n-chip--default {
        border-color: var(--n-border-2);
        background: rgb(var(--n-ink) / 0.07);
        color: var(--n-text-2);
      }

      .n-chip--tag.n-chip--primary {
        border-color: color-mix(in srgb, var(--n-color-primary) 22%, transparent);
        background: var(--n-color-primary-alpha-10);
        color: var(--n-color-primary-bright);
      }

      .n-chip--tag.n-chip--secondary {
        border-color: color-mix(in srgb, var(--n-color-secondary) 22%, transparent);
        background: var(--n-color-secondary-alpha-10);
        color: var(--n-color-secondary-bright);
      }

      .n-chip--tag.n-chip--success {
        border-color: rgba(52, 168, 83, 0.22);
        background: var(--n-color-success-alpha-10);
        color: var(--n-color-success);
      }

      .n-chip--tag.n-chip--warning {
        border-color: rgba(251, 188, 5, 0.22);
        background: var(--n-color-warning-alpha-10);
        color: var(--n-color-warning);
      }

      .n-chip--tag.n-chip--danger {
        border-color: rgba(234, 67, 53, 0.22);
        background: var(--n-color-danger-alpha-10);
        color: var(--n-color-danger);
      }

      :host(.n-chip-with-avatar) .n-chip--tag {
        padding-block: 3px;
        padding-inline: 5px 10px;
      }

      .n-chip--disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      .n-chip__content {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .n-chip__toggle {
        margin: 0;
        padding: 0;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        letter-spacing: inherit;
        cursor: inherit;
      }

      /* The whole pill is the button, except its remove button. */
      .n-chip__toggle::after {
        position: absolute;
        inset: -1px;
        border-radius: var(--n-radius-full);
        content: '';
      }

      .n-chip__toggle:focus-visible {
        outline: none;
      }

      .n-chip__toggle:focus-visible::after {
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
      }

      .n-chip__remove {
        position: relative;
        z-index: 1;
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        margin: 0;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        opacity: 0.45;
        cursor: pointer;
        transition: opacity 120ms ease;
      }

      @media (hover: hover) {
        .n-chip__remove:hover:not(:disabled) {
          opacity: 1;
        }
      }

      .n-chip__remove:focus-visible {
        opacity: 1;
        outline: 2px solid var(--n-color-primary-bright);
        outline-offset: 2px;
        border-radius: var(--n-radius-full);
      }

      .n-chip__remove:disabled {
        cursor: not-allowed;
      }

      @media (prefers-reduced-motion: reduce) {
        .n-chip,
        .n-chip__remove {
          transition: none;
        }
      }
    `,
  ],
})
export class NChip {
  protected readonly t = injectNeuralMessages();
  protected readonly id = `n-chip-${inject(APP_ID)}-${++inject(CHIP_IDS).next}`;
  /** Filter chips are selectable pills; tag chips are semantic labels. */
  readonly mode = input<NChipMode>('filter');
  /** Semantic treatment used mainly by tag mode. */
  readonly variant = input<NChipVariant>('default');
  /** Density scale for filter chips and projected tag content. */
  readonly size = input<NChipSize>('md');
  /** Active visual state for filter chips. */
  readonly selected = input(false, { transform: booleanAttribute });
  /** Reduces opacity and disables interaction, including remove actions. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Appends a close affordance and emits the removed event on click. */
  readonly removable = input(false, { transform: booleanAttribute });
  /**
   * Emitted with the opposite state when a filter chip is pressed, with the
   * pointer or the keyboard. The app decides, or `[(selected)]` keeps it.
   */
  readonly selectedChange = output<boolean>();
  /**
   * Emitted when the remove button is pressed, or Delete or Backspace on a
   * filter chip. The app removes the chip.
   */
  readonly removed = output<void>();

  protected handleToggle(): void {
    this.selectedChange.emit(!this.selected());
  }

  protected handleKeydown(event: KeyboardEvent): void {
    if (this.removable() && ['Delete', 'Backspace'].includes(event.key)) {
      event.preventDefault();
      this.handleRemove();
    }
  }

  handleRemove(): void {
    if (!this.disabled()) {
      this.removed.emit();
    }
  }
}
