import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  PLATFORM_ID,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import type { NFlowPanelPosition } from '@neuralangular/angular-flow/core';

import { NFlowStore } from '../../store/flow.store.js';

/** Plays back recorded execution events and lets the user step through the trace. */
@Component({
  selector: 'n-flow-execution-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-panel nf-execution-bar-host',
    '[class]': '"nf-panel--" + position()',
    'data-nf-nodrag': 'true',
  },
  template: `
    @if (visible()) {
      <div
        class="nf-execution-bar"
        role="region"
        aria-label="Execution Time-Travel Replay"
        (pointerdown)="$event.stopPropagation()"
      >
        <div class="nf-execution-bar__row">
          <div class="nf-execution-bar__controls">
            <button
              type="button"
              class="nf-exec-btn"
              [disabled]="!canStepBack()"
              (click)="stepBack()"
              title="Previous execution step"
              aria-label="Previous step"
            >
              &#9664;
            </button>

            <button
              type="button"
              class="nf-exec-btn nf-exec-btn--primary"
              [disabled]="totalSteps() <= 1"
              (click)="togglePlay()"
              [title]="isPlaying() ? 'Pause replay' : 'Play execution replay'"
              [attr.aria-label]="isPlaying() ? 'Pause replay' : 'Play replay'"
            >
              {{ isPlaying() ? '&#10074;&#10074;' : '&#9654;' }}
            </button>

            <button
              type="button"
              class="nf-exec-btn"
              [disabled]="!canStepForward()"
              (click)="stepForward()"
              title="Next execution step"
              aria-label="Next step"
            >
              &#9654;|
            </button>
          </div>

          <div class="nf-execution-bar__scrubber">
            <div class="nf-execution-bar__meta">
              <span
                class="nf-execution-bar__badge"
                [attr.data-status]="store.executionState().status"
              >
                {{ store.isReplaying() ? 'REPLAY' : store.executionState().status.toUpperCase() }}
              </span>
              <span class="nf-execution-bar__step-label">
                {{ activeEventLabel() }}
              </span>
              <span class="nf-execution-bar__counter">
                {{ Math.max(0, stepIndex() + 1) }} / {{ totalSteps() }}
              </span>
            </div>

            @if (totalSteps() > 1) {
              <input
                type="range"
                class="nf-execution-bar__range"
                [min]="0"
                [max]="totalSteps() - 1"
                [value]="Math.max(0, stepIndex())"
                (input)="onScrub($event)"
                aria-label="Execution step scrubber"
              />
            }
          </div>

          <div class="nf-execution-bar__stats">
            <span class="nf-exec-stat" title="Total latency">
              {{ summary().totalLatencyMs }}ms
            </span>
            @if (summary().totalTokens > 0) {
              <span class="nf-exec-stat" title="Total tokens">
                {{ summary().totalTokens }} tok
              </span>
            }
            @if (summary().totalCostUsd > 0) {
              <span class="nf-exec-stat" title="Estimated cost">
                \${{ summary().totalCostUsd.toFixed(4) }}
              </span>
            }
          </div>

          <button
            type="button"
            class="nf-exec-btn nf-exec-btn--ghost"
            (click)="clear()"
            title="Clear execution overlay"
            aria-label="Clear execution overlay"
          >
            &times;
          </button>
        </div>
      </div>
    }
  `,
})
export class NFlowExecutionBarComponent {
  protected readonly store = inject(NFlowStore);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly Math = Math;

  /** Anchor point for this panel within the viewport. */
  readonly position = input<NFlowPanelPosition>('bottom-center');
  /** Milliseconds between consecutive events during automatic playback. */
  readonly stepIntervalMs = input(650);

  protected readonly isPlaying = signal(false);
  private playbackTimer: ReturnType<typeof setInterval> | null = null;

  protected readonly stepIndex = this.store.replayStepIndex;
  protected readonly totalSteps = this.store.replayTotalSteps;
  protected readonly summary = this.store.executionSummary;

  protected readonly visible = computed(
    () => this.store.hasExecutionData() && this.totalSteps() > 0,
  );

  protected readonly canStepBack = computed(() => this.stepIndex() > 0);
  protected readonly canStepForward = computed(
    () => this.stepIndex() < this.totalSteps() - 1,
  );

  protected readonly activeEventLabel = computed(() => {
    const evt = this.store.executionState().activeEvent;
    if (!evt) {
      return this.store.activeTrace()?.name ?? 'Execution trace';
    }
    if (evt.label) {
      return evt.label;
    }
    if (evt.kind === 'node-status' && evt.nodeId) {
      return `Node ${evt.nodeId} → ${evt.status ?? 'running'}`;
    }
    if (evt.kind === 'edge-transfer' && evt.edgeId) {
      return `Edge ${evt.edgeId} payload transfer`;
    }
    return evt.kind;
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.stopPlayback());
  }

  protected onScrub(event: Event): void {
    this.stopPlayback();
    const target = event.target as HTMLInputElement;
    const next = Number(target.value);
    if (!Number.isNaN(next)) {
      this.store.seekExecutionStep(next);
    }
  }

  protected stepBack(): void {
    this.stopPlayback();
    this.store.seekExecutionStep(this.stepIndex() - 1);
  }

  protected stepForward(): void {
    this.stopPlayback();
    this.store.seekExecutionStep(this.stepIndex() + 1);
  }

  protected togglePlay(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    if (this.isPlaying()) {
      this.stopPlayback();
      return;
    }

    const total = this.totalSteps();
    if (total <= 1) {
      return;
    }

    // Restart from 0 if already at the end
    if (this.stepIndex() >= total - 1) {
      this.store.seekExecutionStep(0);
    }

    this.isPlaying.set(true);
    this.playbackTimer = setInterval(() => {
      const next = this.stepIndex() + 1;
      if (next >= this.totalSteps()) {
        this.stopPlayback();
        return;
      }
      this.store.seekExecutionStep(next);
    }, Math.max(150, this.stepIntervalMs()));
  }

  protected clear(): void {
    this.stopPlayback();
    this.store.clearExecution();
  }

  private stopPlayback(): void {
    if (this.playbackTimer !== null) {
      clearInterval(this.playbackTimer);
      this.playbackTimer = null;
    }
    this.isPlaying.set(false);
  }
}
