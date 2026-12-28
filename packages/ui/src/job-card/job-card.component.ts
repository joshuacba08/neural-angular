import { Component, computed, input, numberAttribute } from '@angular/core';

const optionalNumberAttribute = (value: unknown): number | undefined => {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  return numberAttribute(value);
};

/** Summary of a background job, with thumbnail, status and progress. */
@Component({
  selector: 'n-job-card',
  standalone: true,
  template: `
    <div class="n-job-card">
      <div class="n-job-card__header">
        @if (thumbnail()) {
          <img [src]="thumbnail()" alt="" class="n-job-card__thumbnail" />
        } @else {
          <div class="n-job-card__thumbnail-placeholder"></div>
        }
        <div class="n-job-card__info">
          <h4 class="n-job-card__title" [attr.title]="title()">{{ title() }}</h4>
          <span class="n-job-card__subtitle">{{ subtitle() }}</span>
        </div>
        @if (status()) {
          <span
            class="n-job-card__badge"
            [class.n-job-card__badge--primary]="statusType() === 'primary'"
            [class.n-job-card__badge--success]="statusType() === 'success'"
            [class.n-job-card__badge--warning]="statusType() === 'warning'"
            [class.n-job-card__badge--danger]="statusType() === 'danger'"
            [class.n-job-card__badge--neutral]="statusType() === 'neutral'"
          >
            {{ status() }}
          </span>
        }
      </div>

      @if (progress() !== undefined && progress() !== null) {
        <div class="n-job-card__progress-section">
          <div class="n-job-card__progress-header">
            <span class="n-job-card__progress-title">{{ progressLabel() }}</span>
            <span class="n-job-card__progress-pct">{{ percent() }}%</span>
          </div>
          <div
            class="n-job-card__progress-track"
            role="progressbar"
            aria-valuemin="0"
            aria-valuemax="100"
            [attr.aria-label]="progressLabel() || title()"
            [attr.aria-valuenow]="percent()"
          >
            <div class="n-job-card__progress-fill" [style.width.%]="percent()">
              @if (percent() < 100) {
                <div class="n-job-card__shimmer"></div>
              }
            </div>
          </div>
        </div>
      }

      <div class="n-job-card__content">
        <ng-content />
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }

      .n-job-card {
        border-radius: var(--n-radius-lg);
        border: 1px solid transparent;
        background:
          linear-gradient(var(--n-surface-1), var(--n-surface-1)) padding-box,
          var(--n-gradient-border-subtle) border-box;
        overflow: hidden;
        width: 100%;
        box-sizing: border-box;
      }

      .n-job-card__header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 16px 10px;
      }

      .n-job-card__thumbnail,
      .n-job-card__thumbnail-placeholder {
        width: 68px;
        height: 42px;
        border-radius: 6px;
        background: linear-gradient(135deg, var(--n-surface-2), var(--n-surface-4));
        flex-shrink: 0;
        border: 1px solid rgb(var(--n-ink) / 0.06);
        object-fit: cover;
      }

      .n-job-card__info {
        flex: 1;
        min-width: 0;
      }

      .n-job-card__title {
        font-size: var(--n-font-size-13, 13px);
        font-weight: var(--n-font-weight-semibold, 600);
        margin: 0 0 2px 0;
        color: var(--n-text-1);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .n-job-card__subtitle {
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-10, 10px);
        color: var(--n-text-3);
      }

      .n-job-card__badge {
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-10, 10px);
        padding: 3px 10px;
        border-radius: 99px;
        border: 1px solid transparent;
        white-space: nowrap;
      }

      .n-job-card__badge--primary {
        background: color-mix(in srgb, var(--n-color-primary) 15%, transparent);
        color: var(--n-color-primary-light, #8ab4f8);
        border-color: color-mix(in srgb, var(--n-color-primary) 25%, transparent);
      }

      .n-job-card__badge--success {
        background: rgba(52, 168, 83, 0.15);
        color: var(--n-color-success, #81c995);
        border-color: rgba(52, 168, 83, 0.25);
      }

      .n-job-card__badge--warning {
        background: rgba(251, 188, 5, 0.15);
        color: var(--n-color-warning, #fdd663);
        border-color: rgba(251, 188, 5, 0.25);
      }

      .n-job-card__badge--danger {
        background: rgba(234, 67, 53, 0.15);
        color: var(--n-color-danger, #f28b82);
        border-color: rgba(234, 67, 53, 0.25);
      }

      .n-job-card__badge--neutral {
        background: rgb(var(--n-ink) / 0.08);
        color: var(--n-text-2);
        border-color: rgb(var(--n-ink) / 0.12);
      }

      .n-job-card__progress-section {
        padding: 0 16px 10px;
      }

      .n-job-card__progress-header {
        display: flex;
        justify-content: space-between;
        margin-bottom: 6px;
      }

      .n-job-card__progress-title {
        font-size: var(--n-font-size-11, 11.5px);
        color: var(--n-text-2);
      }

      .n-job-card__progress-pct {
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-11, 11px);
        color: var(--n-text-1);
      }

      .n-job-card__progress-track {
        height: 5px;
        background: rgb(var(--n-ink) / 0.06);
        border-radius: 99px;
        overflow: hidden;
        position: relative;
      }

      .n-job-card__progress-fill {
        height: 100%;
        border-radius: 99px;
        background: linear-gradient(
          90deg,
          var(--n-color-primary, #4f8eff),
          var(--n-color-secondary, #7b5cf6),
          var(--n-color-tertiary, #d946ef)
        );
        position: relative;
        overflow: hidden;
        transition: width var(--n-transition-slow);
      }

      @media (prefers-reduced-motion: reduce) {
        .n-job-card__progress-fill {
          transition: none;
        }

        .n-job-card__shimmer {
          display: none;
        }
      }

      .n-job-card__shimmer {
        position: absolute;
        inset: 0;
        background: linear-gradient(
          90deg,
          transparent 0%,
          rgb(var(--n-ink) / 0.18) 50%,
          transparent 100%
        );
        animation: n-job-card-shimmer 1.5s ease-in-out infinite;
      }

      .n-job-card__content {
        margin: 0 16px 14px;
        padding: 10px 12px;
        border: 1px solid var(--n-border-0);
        border-radius: 10px;
        background: rgb(var(--n-ink) / 0.02);
      }

      .n-job-card__content:empty {
        display: none;
      }

      @keyframes n-job-card-shimmer {
        0% {
          transform: translateX(calc(-100% * var(--n-dir, 1)));
        }
        100% {
          transform: translateX(calc(200% * var(--n-dir, 1)));
        }
      }

      @media (forced-colors: active) {
        .n-job-card__progress-track {
          outline: 1px solid CanvasText;
        }

        .n-job-card__progress-fill {
          background: Highlight;
        }
      }
    `,
  ],
})
export class NJobCard {
  /** URL of the preview image. */
  readonly thumbnail = input<string | undefined>(undefined);
  /** Name of the job. */
  readonly title = input.required<string>();
  /** Text below the name. */
  readonly subtitle = input<string>('');
  /** Text of the status badge. */
  readonly status = input<string | undefined>(undefined);
  /** Color of the status badge. */
  readonly statusType = input<'primary' | 'success' | 'warning' | 'danger' | 'neutral'>('primary');
  /** Percentage from 0 to 100. Hidden when not set. */
  readonly progress = input<number | undefined, unknown>(undefined, {
    transform: optionalNumberAttribute,
  });
  /** Text next to the percentage. */
  readonly progressLabel = input<string>('');

  protected readonly percent = computed(() =>
    Math.min(100, Math.max(0, Math.round(this.progress() ?? 0))),
  );
}
