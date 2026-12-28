import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  numberAttribute,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';

export type NWavyProgressSize = 'sm' | 'md' | 'lg';
export type NWavyProgressTone =
  | 'gemini'
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'danger';

/** Progress bar with the shape of a wave that moves while the work goes on. */
@Component({
  selector: 'n-wavy-progress',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-tone]': 'tone()',
    '[attr.data-size]': 'size()',
  },
  template: `
    @if (label() || showValue()) {
      <div class="n-wavy__meta">
        @if (label()) {
          <span class="n-wavy__label">{{ label() }}</span>
        }
        @if (showValue()) {
          <span class="n-wavy__value" aria-hidden="true">{{
            indeterminate() ? '—' : percent() + '%'
          }}</span>
        }
      </div>
    }
    <div
      class="n-wavy__bar"
      role="progressbar"
      [class.n-wavy__bar--indeterminate]="indeterminate()"
      [attr.aria-label]="label() || ariaLabel()"
      [attr.aria-valuemin]="indeterminate() ? null : 0"
      [attr.aria-valuemax]="indeterminate() ? null : limit()"
      [attr.aria-valuenow]="indeterminate() ? null : clampedValue()"
    >
      <span
        class="n-wavy__wave"
        [style.width.%]="indeterminate() ? 100 : exactPercent()"
      ></span>
      @if (!indeterminate()) {
        <span class="n-wavy__track" [class.n-wavy__track--start]="exactPercent() === 0"></span>
      }
    </div>
  `,
  styles: [
    `
      :host {
        --_from: var(--n-color-primary, #4285f4);
        --_middle: var(--_from);
        --_to: var(--_from);
        /*
         * The wave is made of arcs: --_radius is their outer radius, and --_far
         * the distance from the middle of the bar to their centers.
         */
        --_height: 12px;
        --_line: 4px;
        --_length: 40px;
        --_radius: 16.5px;
        --_far: 10.5px;
        display: grid;
        gap: 6px;
        width: 100%;
      }

      :host([data-size='sm']) {
        --_height: 8px;
        --_line: 3px;
        --_length: 28px;
        --_radius: 12.55px;
        --_far: 8.55px;
      }

      :host([data-size='lg']) {
        --_height: 18px;
        --_line: 6px;
        --_length: 56px;
        --_radius: 22.33px;
        --_far: 13.33px;
      }

      :host([data-tone='gemini']) {
        --_middle: var(--n-color-secondary, #7b5cf6);
        --_to: var(--n-color-tertiary, #d946ef);
      }

      :host([data-tone='secondary']) {
        --_from: var(--n-color-secondary, #7b5cf6);
      }

      :host([data-tone='success']) {
        --_from: var(--n-color-success, #34a853);
      }

      :host([data-tone='warning']) {
        --_from: var(--n-color-warning, #fbbc05);
      }

      :host([data-tone='danger']) {
        --_from: var(--n-color-danger, #ea4335);
      }

      .n-wavy__meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--n-space-3, 12px);
      }

      .n-wavy__label {
        color: var(--n-text-2);
        font-size: var(--n-font-size-12, 12px);
        font-weight: var(--n-font-weight-medium, 500);
        line-height: 1.35;
      }

      .n-wavy__value {
        margin-inline-start: auto;
        color: var(--n-text-2);
        font-family: var(--n-font-mono);
        font-size: 11px;
        font-weight: var(--n-font-weight-semibold, 600);
        line-height: 1;
      }

      .n-wavy__bar {
        display: flex;
        align-items: center;
        height: var(--_height);
        overflow: hidden;
      }

      .n-wavy__wave {
        --_arc:
          transparent calc(99% - var(--_line)),
          #000 calc(101% - var(--_line)) 99%, transparent 101%;
        flex: none;
        height: 100%;
        background: linear-gradient(90deg, var(--_from), var(--_middle) 50%, var(--_to));
        mask:
          radial-gradient(
              var(--_radius) at 50% calc(100% + var(--_far)),
              var(--_arc)
            )
            0 0 / var(--_length) 51% repeat-x,
          radial-gradient(
              var(--_radius) at 50% calc(0% - var(--_far)),
              var(--_arc)
            )
            calc(var(--_length) / 2) 100% / var(--_length) 51% repeat-x;
        /* Without a bounce: the bar must not show more than its value. */
        transition: width var(--n-duration-spring-default, 500ms)
          var(--n-spring-effects-default, cubic-bezier(0.18, 0.89, 0.32, 1));
        animation: n-wavy-flow 1.4s linear infinite;
      }

      /* The rest of the bar, with a dot where it ends. */
      .n-wavy__track {
        position: relative;
        flex: 1 1 0;
        min-width: 0;
        height: 4px;
        margin-inline-start: 5px;
        overflow: hidden;
        border-radius: 9999px;
        background: rgb(var(--n-ink, 255 255 255) / 0.12);
      }

      .n-wavy__track--start {
        margin-inline-start: 0;
      }

      .n-wavy__track::after {
        content: '';
        position: absolute;
        inset-block: 0;
        inset-inline-end: 0;
        width: 4px;
        border-radius: inherit;
        background: var(--_to);
      }

      /* A light runs along the whole wave. */
      .n-wavy__bar--indeterminate .n-wavy__wave {
        background:
          linear-gradient(
              90deg,
              transparent,
              var(--_from) 20%,
              var(--_middle) 50%,
              var(--_to) 80%,
              transparent
            )
            0 0 / 60% 100% no-repeat,
          rgb(var(--n-ink, 255 255 255) / 0.12);
        animation:
          n-wavy-flow 1.4s linear infinite,
          n-wavy-light 1.8s cubic-bezier(0.4, 0, 0.4, 1) infinite;
      }

      @media (forced-colors: active) {
        .n-wavy__wave,
        .n-wavy__bar--indeterminate .n-wavy__wave {
          background: Highlight;
          forced-color-adjust: none;
        }

        .n-wavy__track {
          background: GrayText;
          forced-color-adjust: none;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .n-wavy__wave {
          transition: none;
          animation: none;
        }

        /* Without the movement, a full bar that fades still says "working". */
        .n-wavy__bar--indeterminate .n-wavy__wave {
          background: linear-gradient(90deg, var(--_from), var(--_middle) 50%, var(--_to));
          animation: n-wavy-fade 2.4s ease-in-out infinite;
        }
      }

      @keyframes n-wavy-flow {
        to {
          mask-position:
            var(--_length) 0,
            calc(var(--_length) * 1.5) 100%;
        }
      }

      @keyframes n-wavy-light {
        from {
          background-position:
            -150% 0,
            0 0;
        }

        to {
          background-position:
            250% 0,
            0 0;
        }
      }

      @keyframes n-wavy-fade {
        50% {
          opacity: 0.35;
        }
      }
    `,
  ],
})
export class NWavyProgress {
  private readonly t = injectNeuralMessages();

  /** Current value, from 0 to `max`. */
  readonly value = input(0, { transform: numberAttribute });
  /** Value that means complete. */
  readonly max = input(100, { transform: numberAttribute });
  /** Shows an animation instead of a value, for work of unknown duration. */
  readonly indeterminate = input(false, { transform: booleanAttribute });
  /** Height of the wave: 8, 12 or 18px. */
  readonly size = input<NWavyProgressSize>('md');
  /** Color of the wave. */
  readonly tone = input<NWavyProgressTone>('gemini');
  /** Text above the bar, also used as its accessible name. */
  readonly label = input<string | undefined>(undefined);
  /** Accessible name used when there is no visible label. */
  readonly ariaLabel = input(this.t.progress);
  /** Shows the percentage. */
  readonly showValue = input(false, { transform: booleanAttribute });

  protected readonly limit = computed(() => {
    const max = this.max();
    return Number.isFinite(max) && max > 0 ? max : 100;
  });

  protected readonly clampedValue = computed(() => {
    const value = this.value();
    return Number.isFinite(value) ? Math.max(0, Math.min(this.limit(), value)) : 0;
  });

  protected readonly exactPercent = computed(
    () => (this.clampedValue() / this.limit()) * 100,
  );

  protected readonly percent = computed(() => Math.round(this.exactPercent()));
}
