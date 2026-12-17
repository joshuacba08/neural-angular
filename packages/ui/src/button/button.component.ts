import { booleanAttribute, Component, computed, input } from '@angular/core';

import type {
  NButtonSize,
  NButtonType,
  NButtonVariant,
} from './button.types.js';

/** Button with several levels of emphasis, sizes and a loading state. */
@Component({
  selector: 'n-button',
  standalone: true,
  template: `
    <button
      class="n-button"
      [class.n-button--primary]="variant() === 'primary'"
      [class.n-button--gemini]="variant() === 'gemini'"
      [class.n-button--accent]="variant() === 'accent'"
      [class.n-button--danger]="variant() === 'danger'"
      [class.n-button--outline]="variant() === 'outline'"
      [class.n-button--outline-gemini]="variant() === 'outline-gemini'"
      [class.n-button--tonal]="variant() === 'tonal'"
      [class.n-button--tonal-violet]="variant() === 'tonal-violet'"
      [class.n-button--ghost]="variant() === 'ghost'"
      [class.n-button--secondary]="variant() === 'secondary'"
      [class.n-button--sm]="size() === 'sm'"
      [class.n-button--md]="size() === 'md'"
      [class.n-button--lg]="size() === 'lg'"
      [class.n-button--xl]="size() === 'xl'"
      [class.n-button--full]="fullWidth()"
      [class.n-button--ico]="iconOnly()"
      [class.n-button--loading]="loading()"
      [type]="type()"
      [disabled]="isDisabled()"
      [attr.aria-busy]="loading() ? 'true' : null"
      [attr.aria-label]="iconOnly() ? ariaLabel() : null"
    >
      @if (loading()) {
        <span class="n-button__loader" aria-hidden="true"></span>
      }
      <span class="n-button__content" [class.n-button__content--hidden]="loading()">
        <ng-content />
      </span>
    </button>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        max-width: 100%;
      }

      :host:has(.n-button--full) {
        display: block;
        width: 100%;
      }

      .n-button {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--n-space-2);
        width: auto;
        max-width: 100%;
        height: 40px;
        padding: 0 22px;
        border: none;
        border-radius: var(--n-radius-full);
        font-family: var(--n-font-body);
        font-size: var(--n-font-size-13);
        font-weight: var(--n-font-weight-semibold);
        letter-spacing: 0.01em;
        line-height: 1;
        white-space: nowrap;
        cursor: pointer;
        user-select: none;
        overflow: hidden;
        transition: all var(--n-duration-base) var(--n-ease-standard);
        min-height: var(--n-touch-target, auto);
      }

      .n-button--sm {
        height: 32px;
        padding: 0 14px;
        font-size: 0.71875rem;
      }

      .n-button--md {
        height: 40px;
        padding: 0 22px;
        font-size: var(--n-font-size-13);
      }

      .n-button--lg {
        height: 48px;
        padding: 0 28px;
        font-size: 0.90625rem;
      }

      .n-button--xl {
        height: 56px;
        padding: 0 36px;
        font-size: 0.96875rem;
      }

      .n-button--ico {
        width: 40px;
        padding: 0;
        border-radius: 50%;
        min-width: var(--n-touch-target, auto);
      }

      .n-button--ico.n-button--sm {
        width: 32px;
      }

      .n-button--ico.n-button--lg {
        width: 48px;
      }

      .n-button--ico.n-button--xl {
        width: 56px;
      }

      .n-button--full {
        width: 100%;
      }

      .n-button--primary {
        background: var(--n-gradient-primary-secondary);
        color: #fff;
        box-shadow: 0 2px 12px rgba(66, 133, 244, 0.3);
      }

      @media (hover: hover) {
        .n-button--primary:hover:not(:disabled) {
          filter: brightness(1.12);
          box-shadow: var(--n-glow-primary-md);
        }
      }

      .n-button--gemini {
        background: var(--n-gradient-gemini);
        color: #fff;
        box-shadow: var(--n-glow-gradient-sm);
      }

      @media (hover: hover) {
        .n-button--gemini:hover:not(:disabled) {
          filter: brightness(1.1);
        }
      }

      .n-button--accent {
        background: var(--n-gradient-secondary-tertiary);
        color: #fff;
        box-shadow: 0 2px 12px rgba(123, 92, 246, 0.28);
      }

      @media (hover: hover) {
        .n-button--accent:hover:not(:disabled) {
          filter: brightness(1.12);
          box-shadow: var(--n-glow-secondary-md);
        }
      }

      .n-button--danger {
        background: color-mix(in srgb, var(--n-color-danger) 88%, #000);
        color: #fff;
      }

      @media (hover: hover) {
        .n-button--danger:hover:not(:disabled) {
          box-shadow: var(--n-glow-danger-sm);
        }
      }

      .n-button--outline {
        border: 1px solid transparent;
        background:
          transparent padding-box,
          var(--n-gradient-primary-secondary) border-box;
        color: var(--n-color-primary);
      }

      @media (hover: hover) {
        .n-button--outline:hover:not(:disabled) {
          background:
            rgba(66, 133, 244, 0.08) padding-box,
            var(--n-gradient-primary-secondary) border-box;
        }
      }

      .n-button--outline-gemini {
        border: 1px solid transparent;
        background:
          transparent padding-box,
          var(--n-gradient-gemini) border-box;
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .n-button--outline-gemini:hover:not(:disabled) {
          background:
            var(--n-gradient-surface-strong) padding-box,
            var(--n-gradient-gemini) border-box;
        }
      }

      .n-button--tonal {
        border: 1px solid rgba(66, 133, 244, 0.18);
        background: var(--n-color-primary-alpha-10);
        color: var(--n-color-primary);
      }

      @media (hover: hover) {
        .n-button--tonal:hover:not(:disabled) {
          background: color-mix(in srgb, var(--n-color-primary) 15%, transparent);
          box-shadow: var(--n-glow-primary-xs);
        }
      }

      .n-button--tonal-violet {
        border: 1px solid rgba(123, 92, 246, 0.18);
        background: var(--n-color-secondary-alpha-10);
        color: var(--n-color-secondary);
      }

      @media (hover: hover) {
        .n-button--tonal-violet:hover:not(:disabled) {
          background: color-mix(in srgb, var(--n-color-secondary) 15%, transparent);
          box-shadow: var(--n-glow-secondary-sm);
        }
      }

      .n-button--ghost {
        border: 1px solid var(--n-border-1);
        background: transparent;
        color: var(--n-color-primary-bright);
      }

      @media (hover: hover) {
        .n-button--ghost:hover:not(:disabled) {
          border-color: rgba(66, 133, 244, 0.25);
          background: var(--n-color-primary-alpha-10);
        }
      }

      .n-button--secondary {
        border: 1px solid var(--n-border-1);
        background: transparent;
        color: var(--n-text-2);
      }

      @media (hover: hover) {
        .n-button--secondary:hover:not(:disabled) {
          color: var(--n-text-1);
          background: rgb(var(--n-ink) / 0.05);
        }
      }

      .n-button:not(:disabled):active {
        transform: scale(0.96);
      }

      .n-button:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: 3px;
      }

      .n-button:disabled {
        cursor: not-allowed;
        opacity: 0.3;
        pointer-events: none;
      }

      .n-button__content {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: var(--n-space-2);
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .n-button__content--hidden {
        opacity: 0;
      }

      .n-button__loader {
        position: absolute;
        width: 13px;
        height: 13px;
        border: 2px solid color-mix(in srgb, currentColor 28%, transparent);
        border-top-color: currentColor;
        border-radius: var(--n-radius-full);
        animation: n-button-spin 0.65s linear infinite;
      }

      @media (prefers-reduced-motion: reduce) {
        .n-button {
          transition: none;
        }

        .n-button__loader {
          animation: none;
        }
      }

      @keyframes n-button-spin {
        to {
          transform: rotate(1turn);
        }
      }
    `,
  ],
})
export class NButton {
  /** Visual treatment of the button. */
  readonly variant = input<NButtonVariant>('primary');
  /** Button height and horizontal padding. */
  readonly size = input<NButtonSize>('md');
  /** Native button type attribute. */
  readonly type = input<NButtonType>('button');
  /** Disables user interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows a spinner, disables the button, and sets aria-busy. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Expands the button to the full container width. */
  readonly fullWidth = input(false, { transform: booleanAttribute });
  /** Renders a circular icon button. Pair with ariaLabel. */
  readonly iconOnly = input(false, { transform: booleanAttribute });
  /** Accessible label when iconOnly is true. */
  readonly ariaLabel = input<string | null>(null);

  readonly isDisabled = computed(() => this.disabled() || this.loading());
}
