import { booleanAttribute, Component, computed, input, output } from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type { NAlertVariant } from './alert.types.js';

/** Inline message about the state of the page or a task. */
@Component({
  selector: 'n-alert',
  standalone: true,
  imports: [NIcon],
  template: `
    <div
      class="n-alert"
      [class.n-alert--success]="variant() === 'success'"
      [class.n-alert--warning]="variant() === 'warning'"
      [class.n-alert--danger]="variant() === 'danger'"
      [class.n-alert--info]="variant() === 'info'"
      [attr.role]="urgent() ? 'alert' : 'status'"
    >
      @if (computedIcon()) {
        <n-icon [name]="computedIcon()!" class="n-alert__icon" size="sm" />
      }

      <div class="n-alert__body">
        @if (title()) {
          <div class="n-alert__title">{{ title() }}</div>
        }
        @if (description()) {
          <div class="n-alert__description">{{ description() }}</div>
        }
      </div>

      <div class="n-alert__actions">
        <ng-content />
      </div>

      @if (closable()) {
        <button
          type="button"
          class="n-alert__close"
          [attr.aria-label]="t.closeAlert"
          (click)="handleClose()"
        >
          <n-icon name="x" size="xs" />
        </button>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-alert {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px 14px;
        border-radius: 10px;
        border: 1px solid transparent;
        font-family: var(--n-font-body);
        box-sizing: border-box;
      }

      .n-alert--success {
        background: rgba(52, 168, 83, 0.08);
        border-color: rgba(52, 168, 83, 0.22);
        color: var(--n-color-success);
      }

      .n-alert--warning {
        background: rgba(251, 188, 5, 0.07);
        border-color: rgba(251, 188, 5, 0.22);
        color: var(--n-color-warning);
      }

      .n-alert--danger {
        background: rgba(234, 67, 53, 0.07);
        border-color: rgba(234, 67, 53, 0.22);
        color: var(--n-color-danger);
      }

      .n-alert--info {
        background: color-mix(in srgb, var(--n-color-info) 7%, transparent);
        border-color: color-mix(in srgb, var(--n-color-info) 22%, transparent);
        color: color-mix(in srgb, var(--n-color-info) 80%, var(--n-text-1));
      }

      .n-alert__icon {
        flex-shrink: 0;
        margin-top: 1px;
        color: inherit;
      }

      .n-alert__body {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
        overflow-wrap: anywhere;
      }

      .n-alert__title {
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
        line-height: 1.4;
        color: inherit;
      }

      .n-alert__description {
        font-size: var(--n-font-size-12);
        line-height: 1.4;
      }

      .n-alert--success .n-alert__description {
        color: color-mix(in srgb, var(--n-color-success) 75%, var(--n-text-1));
      }

      .n-alert--warning .n-alert__description {
        color: color-mix(in srgb, var(--n-color-warning) 75%, var(--n-text-1));
      }

      .n-alert--danger .n-alert__description {
        color: color-mix(in srgb, var(--n-color-danger) 75%, var(--n-text-1));
      }

      .n-alert--info .n-alert__description {
        color: color-mix(in srgb, var(--n-color-info) 75%, var(--n-text-1));
      }

      .n-alert__actions {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        margin-inline-start: auto;
      }

      .n-alert__actions:empty {
        display: none;
      }

      /* On a phone the actions go below the text. */
      @media (max-width: 480px) {
        .n-alert {
          flex-wrap: wrap;
        }

        .n-alert__body {
          flex-basis: 60%;
        }

        .n-alert__actions {
          flex-basis: 100%;
          flex-wrap: wrap;
          order: 1;
          margin-inline-start: 0;
        }
      }

      .n-alert__actions ::ng-deep button {
        font-family: var(--n-font-mono);
        font-size: 9.5px;
        padding: 3px 10px;
        border-radius: var(--n-radius-full);
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        background: transparent;
        border: 1px solid transparent;
        transition:
          background-color 150ms ease,
          border-color 150ms ease,
          color 150ms ease;
      }

      .n-alert--success .n-alert__actions ::ng-deep button {
        background: rgba(52, 168, 83, 0.14);
        border-color: rgba(52, 168, 83, 0.25);
        color: var(--n-color-success);
      }

      @media (hover: hover) {
        .n-alert--success .n-alert__actions ::ng-deep button:hover {
          background: rgba(52, 168, 83, 0.22);
        }
      }

      .n-alert--warning .n-alert__actions ::ng-deep button {
        background: rgba(251, 188, 5, 0.14);
        border-color: rgba(251, 188, 5, 0.25);
        color: var(--n-color-warning);
      }

      @media (hover: hover) {
        .n-alert--warning .n-alert__actions ::ng-deep button:hover {
          background: rgba(251, 188, 5, 0.22);
        }
      }

      .n-alert--danger .n-alert__actions ::ng-deep button {
        background: rgba(234, 67, 53, 0.14);
        border-color: rgba(234, 67, 53, 0.25);
        color: color-mix(in srgb, var(--n-color-danger) 80%, var(--n-text-1));
      }

      @media (hover: hover) {
        .n-alert--danger .n-alert__actions ::ng-deep button:hover {
          background: rgba(234, 67, 53, 0.22);
        }
      }

      .n-alert--info .n-alert__actions ::ng-deep button {
        background: color-mix(in srgb, var(--n-color-info) 14%, transparent);
        border-color: color-mix(in srgb, var(--n-color-info) 25%, transparent);
        color: color-mix(in srgb, var(--n-color-info) 80%, var(--n-text-1));
      }

      @media (hover: hover) {
        .n-alert--info .n-alert__actions ::ng-deep button:hover {
          background: color-mix(in srgb, var(--n-color-info) 22%, transparent);
        }
      }

      .n-alert__close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 0;
        background: transparent;
        padding: 6px;
        margin: -4px -6px -6px;
        border-radius: var(--n-radius-sm);
        cursor: pointer;
        flex-shrink: 0;
        color: inherit;
        opacity: 0.45;
        transition: opacity 120ms ease;
        align-self: flex-start;
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .n-alert__close:focus-visible {
        opacity: 1;
        outline: 2px solid currentColor;
      }

      @media (hover: hover) {
        .n-alert__close:hover {
          opacity: 1;
        }
      }
    `,
  ],
})
export class NAlert {
  protected readonly t = injectNeuralMessages();
  /**
   * Color and icon. Screen readers interrupt for `warning` and `danger`, and
   * wait for a pause for `info` and `success`.
   */
  readonly variant = input<NAlertVariant>('info');
  /**
   * Override glyph name from the typed Lucide registry. Falls back to severity
   * default.
   */
  readonly icon = input<string | undefined>(undefined);
  /** Main label text or category title. */
  readonly title = input<string | undefined>(undefined);
  /** Supporting text describing the warning, error, or notification detail. */
  readonly description = input<string | undefined>(undefined);
  /** Shows close affordance on the right and enables close event emitter. */
  readonly closable = input(false, { transform: booleanAttribute });

  /**
   * Emitted when the close button is pressed. The app decides whether to remove
   * the alert.
   */
  readonly close = output<void>();

  protected readonly urgent = computed(() =>
    ['warning', 'danger'].includes(this.variant()),
  );

  readonly computedIcon = computed(() => {
    const customIcon = this.icon();
    if (customIcon !== undefined) {
      return customIcon;
    }
    switch (this.variant()) {
      case 'success':
        return 'check-circle-2';
      case 'warning':
        return 'alert-circle';
      case 'danger':
        return 'x-circle';
      case 'info':
      default:
        return 'info';
    }
  });

  handleClose(): void {
    this.close.emit();
  }
}
