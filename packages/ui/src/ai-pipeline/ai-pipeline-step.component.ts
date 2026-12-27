import {
  booleanAttribute,
  Component,
  computed,
  input,
  numberAttribute,
  signal,
} from '@angular/core';

import { injectNeuralMessages } from '../i18n/neural-messages.provider.js';
import type { NAIPipelineStepStatus } from '../ai/ai.types.js';
import { NBadge } from '../badge/badge.component.js';
import type { NBadgeVariant } from '../badge/badge.types.js';
import { NIcon } from '../icon/icon.component.js';
import { NProgress } from '../progress/progress.component.js';
import type { NProgressVariant } from '../progress/progress.types.js';
import type {
  NAIPipelineDensity,
  NAIPipelineOrientation,
} from './ai-pipeline.types.js';

const optionalNumberAttribute = (value: unknown): number | undefined => {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }

  return numberAttribute(value as number | string);
};

/** Icons that say the result of a step without its color. */
const STATUS_ICONS: Partial<Record<NAIPipelineStepStatus, string>> = {
  success: 'check',
  warning: 'alert-circle',
  error: 'x',
  skipped: 'chevrons-right',
};

/** One step of an `n-ai-pipeline`. Can also be used on its own. */
@Component({
  selector: 'n-ai-pipeline-step',
  standalone: true,
  imports: [NBadge, NIcon, NProgress],
  template: `
    <li
      class="n-ai-pipeline-step"
      role="listitem"
      [attr.aria-current]="isRunning() ? 'step' : null"
      [class.n-ai-pipeline-step--horizontal]="resolvedOrientation() === 'horizontal'"
      [class.n-ai-pipeline-step--compact]="resolvedDensity() === 'compact'"
      [class.n-ai-pipeline-step--queue]="isQueueEmbed()"
      [class.n-ai-pipeline-step--pending]="status() === 'pending'"
      [class.n-ai-pipeline-step--running]="isRunning()"
      [class.n-ai-pipeline-step--success]="status() === 'success'"
      [class.n-ai-pipeline-step--warning]="status() === 'warning'"
      [class.n-ai-pipeline-step--error]="status() === 'error'"
      [class.n-ai-pipeline-step--skipped]="status() === 'skipped'"
    >
      @if (isQueueEmbed()) {
        <span class="n-ai-pipeline-step__marker" aria-hidden="true">
          <span class="n-ai-pipeline-step__marker-core">
            @if (resolvedIcon()) {
              <n-icon [name]="resolvedIcon()" size="xs" />
            }
          </span>
        </span>

        @if (title()) {
          <span class="n-ai-pipeline-step__queue-label">{{ title() }}</span>
        }
        <span class="n-ai-pipeline-step__sr">{{ statusText() }}</span>

        @if (resolvedShowConnector()) {
          <span class="n-ai-pipeline-step__connector" aria-hidden="true"></span>
        }
      } @else {
        <span class="n-ai-pipeline-step__marker" aria-hidden="true">
          <span class="n-ai-pipeline-step__marker-core">
            @if (resolvedIcon()) {
              <n-icon [name]="resolvedIcon()" size="xs" />
            }
          </span>
        </span>

        <div class="n-ai-pipeline-step__body">
          <div class="n-ai-pipeline-step__header">
            <div class="n-ai-pipeline-step__copy">
              @if (title()) {
                <h3>{{ title() }}</h3>
              }
              @if (metadata()) {
                <p class="n-ai-pipeline-step__meta">{{ metadata() }}</p>
              }
            </div>

            @if (resolvedShowStatus()) {
              <n-badge [variant]="statusVariant()" size="sm">
                {{ statusText() }}
              </n-badge>
            }
          </div>

          @if (description()) {
            <p class="n-ai-pipeline-step__description">{{ description() }}</p>
          }

          @if (resolvedShowProgress() && progress() !== undefined && isRunning()) {
            <n-progress
              [ariaLabel]="title() || t.progress"
              [value]="progress() ?? 0"
              [variant]="progressVariant()"
              size="sm"
              [showValue]="true"
            />
          }
        </div>

        @if (resolvedShowConnector()) {
          <span class="n-ai-pipeline-step__connector" aria-hidden="true"></span>
        }
      }
    </li>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      :host-context(.n-ai-pipeline--horizontal) {
        flex: 1;
        min-width: 0;
      }

      .n-ai-pipeline-step {
        --n-ai-pipeline-status-color: var(--n-text-3);

        position: relative;
        display: grid;
        grid-template-columns: 28px minmax(0, 1fr);
        gap: var(--n-space-3);
        min-width: 0;
      }

      .n-ai-pipeline-step--horizontal {
        grid-template-columns: 1fr;
        justify-items: center;
        text-align: center;
      }

      .n-ai-pipeline-step--compact {
        gap: var(--n-space-2);
      }

      .n-ai-pipeline-step--success {
        --n-ai-pipeline-status-color: var(--n-color-success);
      }

      .n-ai-pipeline-step--warning {
        --n-ai-pipeline-status-color: var(--n-color-warning);
      }

      .n-ai-pipeline-step--error {
        --n-ai-pipeline-status-color: var(--n-color-danger);
      }

      .n-ai-pipeline-step--running {
        --n-ai-pipeline-status-color: var(--n-color-primary-bright);
      }

      .n-ai-pipeline-step__marker {
        position: relative;
        display: inline-flex;
        align-items: flex-start;
        justify-content: center;
      }

      .n-ai-pipeline-step__marker-core {
        position: relative;
        box-sizing: content-box;
        z-index: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border: 2px solid
          color-mix(in srgb, var(--n-ai-pipeline-status-color) 70%, var(--n-border-1));
        border-radius: var(--n-radius-full);
        background: color-mix(
          in srgb,
          var(--n-ai-pipeline-status-color) 14%,
          var(--n-pipeline-step-bg)
        );
        color: var(--n-ai-pipeline-status-color);
      }

      .n-ai-pipeline-step--running .n-ai-pipeline-step__marker-core {
        box-shadow: 0 0 0 6px color-mix(in srgb, var(--n-ai-pipeline-status-color) 14%, transparent);
        animation: n-ai-pipeline-pulse 1.5s ease-in-out infinite;
      }

      .n-ai-pipeline-step__body {
        display: grid;
        gap: var(--n-space-2);
        min-width: 0;
        padding-block: var(--n-space-2);
        padding-inline: 0 var(--n-space-3);
        border-radius: var(--n-radius-lg);
        background: transparent;
      }

      .n-ai-pipeline-step--horizontal .n-ai-pipeline-step__body {
        width: 100%;
        padding: 0;
      }

      .n-ai-pipeline-step__header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: var(--n-space-3);
      }

      .n-ai-pipeline-step--horizontal .n-ai-pipeline-step__header {
        flex-direction: column;
        align-items: center;
      }

      .n-ai-pipeline-step__copy {
        min-width: 0;
      }

      .n-ai-pipeline-step__copy h3,
      .n-ai-pipeline-step__description,
      .n-ai-pipeline-step__meta {
        margin: 0;
      }

      .n-ai-pipeline-step__copy h3 {
        color: var(--n-text-1);
        font-size: var(--n-font-size-14);
        font-weight: var(--n-font-weight-semibold);
      }

      .n-ai-pipeline-step__meta {
        margin-top: 2px;
        color: var(--n-text-3);
        font-family: var(--n-font-mono);
        font-size: var(--n-font-size-10);
      }

      .n-ai-pipeline-step__description {
        color: var(--n-text-2);
        font-size: var(--n-font-size-12);
        line-height: 1.55;
      }

      .n-ai-pipeline-step__connector {
        position: absolute;
        inset-inline-start: 11px;
        top: 28px;
        bottom: calc(var(--n-space-4) * -1);
        width: 2px;
        border-radius: var(--n-radius-full);
        background: linear-gradient(
          180deg,
          color-mix(in srgb, var(--n-ai-pipeline-status-color) 44%, transparent),
          var(--n-pipeline-line)
        );
      }

      .n-ai-pipeline-step--horizontal .n-ai-pipeline-step__connector {
        top: 11px;
        inset-inline-end: calc(var(--n-space-5) * -1);
        bottom: auto;
        inset-inline-start: calc(50% + 16px);
        width: auto;
        height: 2px;
        background: linear-gradient(
          calc(90deg * var(--n-dir, 1)),
          color-mix(in srgb, var(--n-ai-pipeline-status-color) 44%, transparent),
          var(--n-pipeline-line)
        );
      }

      .n-ai-pipeline-step--queue {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        min-width: 0;
      }

      .n-ai-pipeline-step--queue .n-ai-pipeline-step__marker-core {
        width: 22px;
        height: 22px;
      }

      .n-ai-pipeline-step--queue .n-ai-pipeline-step__queue-label {
        color: var(--n-ai-pipeline-status-color);
        font-family: var(--n-font-mono);
        font-size: 9px;
        line-height: 1.2;
      }

      .n-ai-pipeline-step__sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      .n-ai-pipeline-step--queue.n-ai-pipeline-step--pending .n-ai-pipeline-step__marker {
        opacity: 0.45;
      }

      .n-ai-pipeline-step--queue.n-ai-pipeline-step--pending .n-ai-pipeline-step__queue-label {
        color: var(--n-text-3);
      }

      .n-ai-pipeline-step--queue .n-ai-pipeline-step__connector {
        top: 11px;
        inset-inline-end: -50%;
        bottom: auto;
        inset-inline-start: 50%;
        width: auto;
        height: 2px;
        background: color-mix(in srgb, var(--n-ai-pipeline-status-color) 35%, transparent);
      }

      .n-ai-pipeline-step--queue.n-ai-pipeline-step--running .n-ai-pipeline-step__marker-core {
        color: var(--n-color-primary-bright);
      }

      .n-ai-pipeline-step--compact .n-ai-pipeline-step__connector {
        bottom: calc(var(--n-space-3) * -1);
      }

      @media (prefers-reduced-motion: reduce) {
        .n-ai-pipeline-step--running .n-ai-pipeline-step__marker-core {
          animation: none;
        }
      }

      @keyframes n-ai-pipeline-pulse {
        0%,
        100% {
          box-shadow: 0 0 0 6px color-mix(in srgb, var(--n-ai-pipeline-status-color) 10%, transparent);
        }

        50% {
          box-shadow: 0 0 0 10px color-mix(in srgb, var(--n-ai-pipeline-status-color) 16%, transparent);
        }
      }

      @media (forced-colors: active) {
        .n-ai-pipeline-step .n-ai-pipeline-step__connector {
          background: CanvasText;
        }

        /* The line goes behind the circles. */
        .n-ai-pipeline-step .n-ai-pipeline-step__marker-core {
          background: Canvas;
        }

        .n-ai-pipeline-step--queue.n-ai-pipeline-step--pending .n-ai-pipeline-step__marker {
          opacity: 1;
        }

        .n-ai-pipeline-step--pending .n-ai-pipeline-step__marker-core {
          border-color: GrayText;
          color: GrayText;
        }

        .n-ai-pipeline-step--running .n-ai-pipeline-step__marker-core {
          border-color: Highlight;
          outline: 2px solid Highlight;
        }
      }
    `,
  ],
})
export class NAIPipelineStep {
  protected readonly t = injectNeuralMessages();
  private readonly contextOrientation = signal<NAIPipelineOrientation>('vertical');
  private readonly contextDensity = signal<NAIPipelineDensity>('comfortable');
  private readonly contextShowProgress = signal(true);
  private readonly contextShowStatus = signal(true);
  private readonly contextShowConnector = signal(true);
  private readonly usePipelineContext = signal(false);

  /** Name of the step. */
  readonly title = input<string | undefined>(undefined);
  /** Text below the title. */
  readonly description = input<string | undefined>(undefined);
  /** Icon name. Replaces the default icon of the status. */
  readonly icon = input<string | undefined>(undefined);
  /** Current status of the step. */
  readonly status = input<NAIPipelineStepStatus>('pending');
  /** Percentage from 0 to 100, shown while the step runs. */
  readonly progress = input<number | undefined>(undefined, {
    transform: optionalNumberAttribute,
  });
  /** Secondary text, such as a model name or duration. */
  readonly metadata = input<string | undefined>(undefined);
  /** Marks the step as the current one. Running steps are always active. */
  readonly active = input(false, { transform: booleanAttribute });
  /** Layout of the step. Ignored inside `n-ai-pipeline`, which sets it. */
  readonly orientation = input<NAIPipelineOrientation>('vertical');
  /** Spacing of the step. Ignored inside `n-ai-pipeline`, which sets it. */
  readonly density = input<NAIPipelineDensity>('comfortable');
  /**
   * Shows the progress bar while the step runs. Ignored inside `n-ai-pipeline`,
   * which sets it.
   */
  readonly showProgress = input(true, { transform: booleanAttribute });
  /** Shows the status badge. Ignored inside `n-ai-pipeline`, which sets it. */
  readonly showStatus = input(true, { transform: booleanAttribute });
  /**
   * Shows the line to the next step. Ignored inside `n-ai-pipeline`, which sets
   * it.
   */
  readonly showConnector = input(true, { transform: booleanAttribute });

  readonly resolvedOrientation = computed(() =>
    this.usePipelineContext() ? this.contextOrientation() : this.orientation(),
  );
  readonly resolvedDensity = computed(() =>
    this.usePipelineContext() ? this.contextDensity() : this.density(),
  );
  readonly resolvedShowProgress = computed(() =>
    this.usePipelineContext() ? this.contextShowProgress() : this.showProgress(),
  );
  readonly resolvedShowStatus = computed(() =>
    this.usePipelineContext() ? this.contextShowStatus() : this.showStatus(),
  );
  readonly resolvedShowConnector = computed(() =>
    this.usePipelineContext() ? this.contextShowConnector() : this.showConnector(),
  );
  readonly isQueueEmbed = computed(
    () =>
      this.resolvedOrientation() === 'horizontal' &&
      this.resolvedDensity() === 'compact' &&
      !this.resolvedShowStatus(),
  );
  protected readonly resolvedIcon = computed(
    () => this.icon() ?? STATUS_ICONS[this.status()] ?? '',
  );
  protected readonly statusText = computed(
    () =>
      ({
        pending: this.t.statusPending,
        running: this.t.statusRunning,
        success: this.t.statusSuccess,
        warning: this.t.statusWarning,
        error: this.t.statusError,
        skipped: this.t.statusSkipped,
      })[this.status()],
  );
  readonly isRunning = computed(
    () => this.active() || this.status() === 'running',
  );

  applyPipelineContext(context: {
    orientation: NAIPipelineOrientation;
    density: NAIPipelineDensity;
    showProgress: boolean;
    showStatus: boolean;
    showConnector: boolean;
  }): void {
    this.usePipelineContext.set(true);
    this.contextOrientation.set(context.orientation);
    this.contextDensity.set(context.density);
    this.contextShowProgress.set(context.showProgress);
    this.contextShowStatus.set(context.showStatus);
    this.contextShowConnector.set(context.showConnector);
  }

  statusVariant(): NBadgeVariant {
    switch (this.status()) {
      case 'success':
        return 'success';
      case 'warning':
        return 'warning';
      case 'error':
        return 'danger';
      case 'running':
        return 'info';
      case 'skipped':
        return 'neutral';
      default:
        return 'neutral';
    }
  }

  progressVariant(): NProgressVariant {
    switch (this.status()) {
      case 'success':
        return 'success';
      case 'warning':
        return 'warning';
      case 'error':
        return 'danger';
      default:
        return 'primary';
    }
  }
}
