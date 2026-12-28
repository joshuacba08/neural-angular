import { isPlatformBrowser } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  OnDestroy,
  output,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { Subscription, timer } from 'rxjs';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import { NIcon } from '../icon/icon.component.js';
import type { NIconName } from '../icon/icon.types.js';
import type {
  NMessageSeverity,
  NMessageSize,
  NMessageVariant,
} from './message.types.js';

/** Inline message with severity, for forms and pages. */
@Component({
  selector: 'n-message',
  standalone: true,
  imports: [NIcon],
  template: `
    @if (visible()) {
      <div
        class="n-message"
        [class.n-message--success]="normalizedSeverity() === 'success'"
        [class.n-message--info]="normalizedSeverity() === 'info'"
        [class.n-message--warn]="normalizedSeverity() === 'warn'"
        [class.n-message--error]="normalizedSeverity() === 'error'"
        [class.n-message--secondary]="normalizedSeverity() === 'secondary'"
        [class.n-message--contrast]="normalizedSeverity() === 'contrast'"
        [class.n-message--outlined]="variant() === 'outlined'"
        [class.n-message--simple]="variant() === 'simple'"
        [class.n-message--sm]="normalizedSize() === 'small'"
        [class.n-message--lg]="normalizedSize() === 'large'"
        [class.n-message--leaving]="leaving()"
        [attr.role]="isAssertive() ? 'alert' : 'status'"
        [attr.aria-live]="isAssertive() ? 'assertive' : 'polite'"
        aria-atomic="true"
      >
        @if (showIcon() && resolvedIcon()) {
          <span class="n-message__icon" aria-hidden="true">
            <n-icon [name]="resolvedIcon()!" [size]="iconSize()" />
          </span>
        }

        <div class="n-message__content">
          @if (text()) {
            <span class="n-message__text">{{ text() }}</span>
          }
          <ng-content />
        </div>

        @if (closable()) {
          <button
            type="button"
            class="n-message__close"
            [attr.aria-label]="t.closeMessage"
            (click)="dismiss()"
          >
            <n-icon name="x" size="xs" />
          </button>
        }
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-message {
        --n-msg-fg: var(--n-color-primary-bright);
        --n-msg-bg: color-mix(in srgb, var(--n-color-primary) 11%, transparent);
        --n-msg-border: color-mix(in srgb, var(--n-color-primary) 28%, transparent);

        display: flex;
        align-items: center;
        gap: var(--n-space-2);
        padding: 10px 14px;
        border: 1px solid var(--n-msg-border);
        border-radius: var(--n-radius-md);
        background: var(--n-msg-bg);
        color: var(--n-msg-fg);
        font-family: var(--n-font-body);
        font-size: var(--n-font-size-13);
        line-height: 1.45;
        animation: n-scale-in 200ms var(--n-ease-decelerate) both;
      }

      .n-message--leaving {
        animation: n-scale-out 150ms var(--n-ease-standard) both;
        pointer-events: none;
      }

      /* Severities */
      .n-message--success {
        --n-msg-fg: var(--n-color-success);
        --n-msg-bg: color-mix(in srgb, var(--n-color-success) 11%, transparent);
        --n-msg-border: color-mix(in srgb, var(--n-color-success) 28%, transparent);
      }

      .n-message--info {
        --n-msg-fg: var(--n-color-primary-bright);
        --n-msg-bg: color-mix(in srgb, var(--n-color-primary) 11%, transparent);
        --n-msg-border: color-mix(in srgb, var(--n-color-primary) 28%, transparent);
      }

      .n-message--warn {
        --n-msg-fg: var(--n-color-warning);
        --n-msg-bg: color-mix(in srgb, var(--n-color-warning) 11%, transparent);
        --n-msg-border: color-mix(in srgb, var(--n-color-warning) 28%, transparent);
      }

      .n-message--error {
        --n-msg-fg: var(--n-color-danger);
        --n-msg-bg: color-mix(in srgb, var(--n-color-danger) 11%, transparent);
        --n-msg-border: color-mix(in srgb, var(--n-color-danger) 28%, transparent);
      }

      .n-message--secondary {
        --n-msg-fg: var(--n-text-2);
        --n-msg-bg: var(--n-surface-2);
        --n-msg-border: var(--n-border-1);
      }

      .n-message--contrast {
        --n-msg-fg: var(--n-contrast-fg, #0b0c12);
        --n-msg-bg: var(--n-contrast-bg, #f4f5f8);
        --n-msg-border: var(--n-contrast-border, #e2e5ef);
      }

      /* Variants */
      .n-message--outlined {
        background: transparent;
        border-color: color-mix(in srgb, var(--n-msg-fg) 48%, transparent);
      }

      .n-message--outlined.n-message--contrast {
        --n-msg-fg: var(--n-text-1);
        border-color: var(--n-border-2);
      }

      .n-message--simple {
        padding: 2px 0;
        border: 0;
        border-radius: 0;
        background: transparent;
      }

      .n-message--simple.n-message--contrast {
        --n-msg-fg: var(--n-text-1);
      }

      /* Sizes */
      .n-message--sm {
        padding: 6px 10px;
        font-size: var(--n-font-size-12);
        border-radius: var(--n-radius-sm);
      }

      .n-message--sm.n-message--simple {
        padding: 1px 0;
      }

      .n-message--lg {
        padding: 14px 18px;
        font-size: var(--n-font-size-15);
        gap: var(--n-space-3);
      }

      .n-message__icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        color: inherit;
      }

      .n-message__content {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
        font-weight: var(--n-font-weight-medium);
      }

      .n-message__close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        flex: 0 0 auto;
        margin-inline-start: auto;
        border: 0;
        border-radius: var(--n-radius-full);
        background: transparent;
        color: inherit;
        opacity: 0.65;
        cursor: pointer;
        transition:
          opacity var(--n-transition-fast),
          background-color var(--n-transition-fast);
        min-width: var(--n-touch-target, auto);
        min-height: var(--n-touch-target, auto);
      }

      .n-message__close:focus-visible {
        opacity: 1;
        background: color-mix(in srgb, currentColor 14%, transparent);
        outline: 2px solid currentColor;
        outline-offset: 1px;
      }

      @media (hover: hover) {
        .n-message__close:hover {
          opacity: 1;
          background: color-mix(in srgb, currentColor 14%, transparent);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .n-message,
        .n-message--leaving {
          animation-duration: 0.01ms !important;
        }
      }
    `,
  ],
})
export class NMessage implements OnDestroy {
  protected readonly t = injectNeuralMessages();
  /** Semantic visual tone and ARIA urgency (warn/error use role="alert"). */
  readonly severity = input<NMessageSeverity>('info');
  /**
   * Surface treatment: tonal fill, border-only outline, or borderless inline
   * text.
   */
  readonly variant = input<NMessageVariant>('filled');
  /** Padding, typography scale, and icon dimension. */
  readonly size = input<NMessageSize>('normal');
  /** Text of the message. Projected content can be used instead. */
  readonly text = input<string | undefined>(undefined);
  /**
   * Overrides the default Lucide icon (circle-check, info, alert-circle,
   * circle-x).
   */
  readonly icon = input<NIconName | undefined>(undefined);
  /** Shows or hides the leading severity icon. */
  readonly showIcon = input(true, { transform: booleanAttribute });
  /** Displays a dismiss button that plays exit animation and emits (close). */
  readonly closable = input(false, { transform: booleanAttribute });
  /** Optional auto-dismiss timeout in milliseconds (runs only in browser). */
  readonly life = input<number | undefined, unknown>(undefined, {
    transform: (val: unknown) =>
      val === undefined || val === null || val === '' ? undefined : numberAttribute(val),
  });

  /** Emitted after the message completes its exit animation. */
  readonly close = output<void>();

  readonly visible = signal(true);
  readonly leaving = signal(false);

  private readonly platformId = inject(PLATFORM_ID);
  private lifeSub = new Subscription();
  private exitSub = new Subscription();

  readonly normalizedSeverity = computed<
    'success' | 'info' | 'warn' | 'error' | 'secondary' | 'contrast'
  >(() => {
    const s = this.severity();
    if (s === 'warning') return 'warn';
    if (s === 'danger') return 'error';
    return s;
  });

  readonly normalizedSize = computed<'small' | 'normal' | 'large'>(() => {
    const sz = this.size();
    if (sz === 'sm') return 'small';
    if (sz === 'lg') return 'large';
    if (sz === 'md') return 'normal';
    return sz;
  });

  readonly isAssertive = computed(() => {
    const s = this.normalizedSeverity();
    return s === 'error' || s === 'warn';
  });

  readonly iconSize = computed<'xs' | 'sm' | 'md'>(() => {
    const sz = this.normalizedSize();
    if (sz === 'small') return 'xs';
    if (sz === 'large') return 'md';
    return 'sm';
  });

  readonly resolvedIcon = computed<NIconName | null>(() => {
    const explicit = this.icon();
    if (explicit !== undefined) {
      return explicit || null;
    }

    switch (this.normalizedSeverity()) {
      case 'success':
        return 'circle-check';
      case 'warn':
        return 'alert-circle';
      case 'error':
        return 'circle-x';
      case 'secondary':
      case 'contrast':
        return 'info';
      default:
        return 'info';
    }
  });

  constructor() {
    effect(() => {
      const ms = this.life();
      this.lifeSub.unsubscribe();
      this.lifeSub = new Subscription();

      if (!isPlatformBrowser(this.platformId) || !ms || ms <= 0 || !this.visible()) {
        return;
      }

      this.lifeSub = timer(ms).subscribe(() => this.dismiss());
    });
  }

  dismiss(): void {
    if (!this.visible() || this.leaving()) {
      return;
    }

    this.lifeSub.unsubscribe();
    this.leaving.set(true);
    this.exitSub.unsubscribe();
    this.exitSub = timer(155).subscribe(() => {
      this.visible.set(false);
      this.leaving.set(false);
      this.close.emit();
    });
  }

  ngOnDestroy(): void {
    this.lifeSub.unsubscribe();
    this.exitSub.unsubscribe();
  }
}
