import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  Renderer2,
} from '@angular/core';

import { NRippleDirective } from '../ripple/ripple.directive.js';
import type {
  NButtonSize,
  NButtonType,
  NButtonVariant,
} from './button.types.js';

/** Button, or link with `href`, with levels of emphasis and a loading state. */
@Component({
  selector: 'n-button',
  standalone: true,
  imports: [NgTemplateOutlet, NRippleDirective],
  template: `
    @if (href() !== undefined && !disabled()) {
      <a
        nRipple
        [class]="classes()"
        [nRippleDisabled]="!ripple() || loading()"
        [href]="href()"
        [attr.target]="target()"
        [attr.aria-disabled]="loading() ? 'true' : null"
        [attr.aria-busy]="loading() ? 'true' : null"
        [attr.aria-current]="selected() ? 'true' : null"
        [attr.aria-label]="ariaLabel()"
      >
        <ng-container [ngTemplateOutlet]="content" />
      </a>
    } @else {
      <button
        nRipple
        [class]="classes()"
        [nRippleDisabled]="!ripple() || isDisabled()"
        [type]="type()"
        [disabled]="disabled()"
        [attr.aria-disabled]="loading() ? 'true' : null"
        [attr.aria-busy]="loading() ? 'true' : null"
        [attr.aria-pressed]="selected() !== undefined ? (selected() ? 'true' : 'false') : null"
        [attr.aria-label]="ariaLabel()"
      >
        <ng-container [ngTemplateOutlet]="content" />
      </button>
    }

    <ng-template #content>
      @if (loading()) {
        <span class="n-button__loader" aria-hidden="true"></span>
      }
      <span class="n-button__content" [class.n-button__content--hidden]="loading()">
        <ng-content />
      </span>
    </ng-template>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        max-width: 100%;
      }

      :host:has(.n-button:disabled) {
        cursor: not-allowed;
      }

      :host:has(.n-button--loading) {
        cursor: progress;
      }

      :host:has(.n-button--full) {
        display: block;
        width: 100%;
      }

      .n-button {
        /* Half of the height. A spring cannot start from a radius of 9999px. */
        --n-morph-pill: max(20px, var(--n-touch-target, 0px) / 2);
        position: relative;
        box-sizing: border-box;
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
        text-decoration: none;
        white-space: nowrap;
        cursor: pointer;
        user-select: none;
        overflow: hidden;
        transition: all var(--n-duration-base) var(--n-ease-standard);
        min-height: var(--n-touch-target, auto);
      }

      .n-button--sm {
        --n-morph-pill: max(16px, var(--n-touch-target, 0px) / 2);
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
        --n-morph-pill: max(24px, var(--n-touch-target, 0px) / 2);
        height: 48px;
        padding: 0 28px;
        font-size: 0.90625rem;
      }

      .n-button--xl {
        --n-morph-pill: 28px;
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
        box-shadow: 0 2px 12px color-mix(in srgb, var(--n-color-primary) 30%, transparent);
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
        box-shadow:
          0 0 24px rgba(79, 142, 255, 0.28),
          0 0 48px rgba(217, 70, 239, 0.16);
      }

      @media (hover: hover) {
        .n-button--gemini:hover:not(:disabled) {
          filter: brightness(1.1);
        }
      }

      .n-button--accent {
        background: var(--n-gradient-secondary-tertiary);
        color: #fff;
        box-shadow: 0 2px 12px color-mix(in srgb, var(--n-color-secondary) 28%, transparent);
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

      /* A gradient border around a transparent button. */
      .n-button--outline::before,
      .n-button--outline-gemini::before {
        content: '';
        position: absolute;
        inset: 0;
        padding: 1px;
        border-radius: inherit;
        background: var(--n-gradient-primary-secondary);
        mask:
          linear-gradient(#000 0 0) content-box exclude,
          linear-gradient(#000 0 0);
        pointer-events: none;
      }

      .n-button--outline-gemini::before {
        background: var(--n-gradient-gemini);
      }

      .n-button--outline {
        background: transparent;
        color: var(--n-color-primary);
      }

      @media (hover: hover) {
        .n-button--outline:hover:not(:disabled) {
          background: color-mix(in srgb, var(--n-color-primary) 8%, transparent);
        }
      }

      .n-button--outline-gemini {
        background: transparent;
        color: var(--n-text-1);
      }

      @media (hover: hover) {
        .n-button--outline-gemini:hover:not(:disabled) {
          background: var(--n-gradient-surface-strong);
        }
      }

      .n-button--tonal {
        border: 1px solid color-mix(in srgb, var(--n-color-primary) 18%, transparent);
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
        border: 1px solid color-mix(in srgb, var(--n-color-secondary) 18%, transparent);
        background: var(--n-color-secondary-alpha-10);
        color: var(--n-color-secondary-bright);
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
          border-color: color-mix(in srgb, var(--n-color-primary) 25%, transparent);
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

      .n-button--neutral {
        border: 1px solid var(--n-button-border-color, var(--n-border-2));
        background: var(--n-button-background, var(--n-surface-2));
        color: var(--n-button-color, var(--n-text-1));
      }

      @media (hover: hover) {
        /* A veil of the text color works over any background. */
        .n-button--neutral:hover:not(:disabled) {
          box-shadow: inset 0 0 0 100vmax color-mix(in srgb, currentColor 8%, transparent);
        }
      }

      /* The variants without a fill get one, so the selected button stands out. */
      .n-button--selected:is(
          .n-button--secondary,
          .n-button--ghost,
          .n-button--outline,
          .n-button--outline-gemini,
          .n-button--tonal,
          .n-button--neutral
        ),
      .n-button--selected:is(
          .n-button--secondary,
          .n-button--ghost,
          .n-button--outline,
          .n-button--outline-gemini,
          .n-button--tonal,
          .n-button--neutral
        ):hover:not(:disabled) {
        border-color: color-mix(in srgb, var(--n-color-primary) 55%, transparent);
        background: color-mix(in srgb, var(--n-color-primary) 24%, transparent);
        color: var(--n-text-1);
      }

      .n-button--selected.n-button--tonal-violet,
      .n-button--selected.n-button--tonal-violet:hover:not(:disabled) {
        border-color: color-mix(in srgb, var(--n-color-secondary) 55%, transparent);
        background: color-mix(in srgb, var(--n-color-secondary) 24%, transparent);
        color: var(--n-text-1);
      }

      .n-button:not(:disabled):active {
        transform: scale(0.96);
      }

      .n-button:focus-visible {
        outline: 2px solid var(--n-color-primary);
        outline-offset: 3px;
      }

      .n-button:disabled {
        opacity: 0.3;
        pointer-events: none;
      }

      .n-button--loading {
        opacity: 0.7;
        pointer-events: none;
      }

      .n-button__content {
        display: inline-flex;
        align-items: center;
        justify-content: safe center;
        gap: var(--n-space-2);
        min-width: 0;
        /* Leaves room for letters such as g and p, which the line cuts. */
        padding-block: 0.25em;
        overflow: hidden;
      }

      .n-button__content--hidden {
        opacity: 0;
      }

      .n-button__loader {
        position: absolute;
        box-sizing: border-box;
        width: 17px;
        height: 17px;
        border: 2px solid color-mix(in srgb, currentColor 28%, transparent);
        border-top-color: currentColor;
        border-radius: var(--n-radius-full);
        animation: n-button-spin 0.65s linear infinite;
      }

      .n-button--expressive {
        border-radius: var(--n-morph-pill);
        transition:
          border-radius var(--n-duration-spring-fast, 340ms)
            var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1)),
          transform var(--n-duration-spring-fast, 340ms)
            var(--n-spring-spatial-fast, cubic-bezier(0.34, 1.56, 0.64, 1)),
          background-color var(--n-duration-fast, 150ms) ease,
          box-shadow var(--n-duration-base, 250ms) ease;
      }

      .n-button--expressive:active:not(:disabled),
      .n-button--expressive.n-button--selected {
        border-radius: var(--n-radius-md, 12px);
      }

      .n-button--expressive:active:not(:disabled) {
        transform: scale(0.96);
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

      @media (forced-colors: active) {
        /* The border of every button comes from the shared styles. */
        .n-button--outline::before,
        .n-button--outline-gemini::before {
          content: none;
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
  /**
   * Turns the button into a link to this address. With the Angular router, call
   * `preventDefault()` on the click and navigate from the app.
   */
  readonly href = input<string | undefined>(undefined);
  /** Where the link opens, such as `_blank` for a new tab. Needs `href`. */
  readonly target = input<string | undefined>(undefined);
  /** Native button type attribute. Links ignore it. */
  readonly type = input<NButtonType>('button');
  /** Disables user interaction. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows a spinner and ignores presses. The button keeps the focus. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Expands the button to the full container width. */
  readonly fullWidth = input(false, { transform: booleanAttribute });
  /** Renders a circular icon button. Pair with ariaLabel. */
  readonly iconOnly = input(false, { transform: booleanAttribute });
  /** Draws a wave where the button is pressed. */
  readonly ripple = input(true, { transform: booleanAttribute });
  /** Rounds the corners less, with a spring, while the button is pressed or selected. */
  readonly expressive = input(false, { transform: booleanAttribute });
  /**
   * Turns the button into a toggle and says if it is on, with `aria-pressed`.
   * A link that is selected has `aria-current` instead.
   */
  readonly selected = input<boolean | undefined>(undefined);
  /** Accessible name, needed when the button only has an icon. */
  readonly ariaLabel = input<string | null>(null);

  readonly isDisabled = computed(() => this.disabled() || this.loading());

  protected readonly classes = computed(() =>
    [
      'n-button',
      `n-button--${this.variant()}`,
      `n-button--${this.size()}`,
      this.fullWidth() ? 'n-button--full' : '',
      this.iconOnly() ? 'n-button--ico' : '',
      this.loading() ? 'n-button--loading' : '',
      this.expressive() ? 'n-button--expressive' : '',
      this.selected() ? 'n-button--selected' : '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  constructor() {
    // A press on an inactive button reaches the host, so `(click)` would run.
    inject(Renderer2).listen(
      inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
      'click',
      (event: Event) => {
        if (this.isDisabled()) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      },
      { capture: true },
    );
  }
}
