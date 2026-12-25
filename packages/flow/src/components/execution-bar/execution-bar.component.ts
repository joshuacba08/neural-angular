import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import type { NFlowPanelPosition } from '@neuralangular/angular-flow/core';

import { injectNFlowMessages } from '../../i18n/flow-messages.provider.js';
import { NFlowStore } from '../../store/flow.store.js';
import { focusCanvas } from '../../utils/focus.js';
import { injectNFlowFormat } from '../../utils/format.js';

const SPEEDS = [1, 2, 4, 0.5] as const;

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
        [attr.aria-label]="t.replay"
        (pointerdown)="$event.stopPropagation()"
      >
        <div class="nf-execution-bar__row">
          <div class="nf-execution-bar__controls">
            <button
              type="button"
              class="nf-exec-btn"
              [attr.aria-disabled]="!canStepBack() || null"
              (click)="stepBack()"
              [title]="t.previousStep"
              [attr.aria-label]="t.previousStep"
            >
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <path fill="currentColor" d="M3 3h2v10H3zM13 3v10L6 8z" />
              </svg>
            </button>

            <button
              type="button"
              class="nf-exec-btn nf-exec-btn--primary"
              [disabled]="totalSteps() <= 1"
              (click)="togglePlay()"
              [title]="isPlaying() ? t.pauseReplay : t.playReplay"
              [attr.aria-label]="isPlaying() ? t.pauseReplay : t.playReplay"
            >
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <path
                  fill="currentColor"
                  [attr.d]="
                    isPlaying() ? 'M4 3h3v10H4zM9 3h3v10H9z' : 'M4 2.5v11l9-5.5z'
                  "
                />
              </svg>
            </button>

            <button
              type="button"
              class="nf-exec-btn"
              [attr.aria-disabled]="!canStepForward() || null"
              (click)="stepForward()"
              [title]="t.nextStep"
              [attr.aria-label]="t.nextStep"
            >
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <path fill="currentColor" d="M11 3h2v10h-2zM3 3v10l7-5z" />
              </svg>
            </button>

            @if (totalSteps() > 1) {
              <button
                type="button"
                class="nf-exec-btn nf-exec-btn--speed"
                (click)="changeSpeed()"
                [title]="t.playbackSpeed(speed())"
                [attr.aria-label]="t.playbackSpeed(speed())"
              >
                {{ format.number(speed()) }}×
              </button>
            }
          </div>

          <div class="nf-execution-bar__scrubber">
            <div class="nf-execution-bar__meta">
              <span
                class="nf-execution-bar__badge"
                [attr.data-status]="store.executionState().status"
              >
                {{
                  store.isReplaying()
                    ? t.replaying
                    : t.status[store.executionState().status]
                }}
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
                [attr.aria-label]="t.executionStep"
                [attr.aria-valuetext]="
                  Math.max(0, stepIndex() + 1) +
                  ' / ' +
                  totalSteps() +
                  ', ' +
                  activeEventLabel()
                "
              />
            }
          </div>

          <div class="nf-execution-bar__stats">
            <span class="nf-exec-stat" [title]="t.totalLatency">
              {{ format.duration(summary().totalLatencyMs) }}
            </span>
            @if (summary().totalTokens > 0) {
              <span class="nf-exec-stat" [title]="t.totalTokens">
                {{ format.number(summary().totalTokens) }} tok
              </span>
            }
            @if (summary().totalCostUsd > 0) {
              <span class="nf-exec-stat" [title]="t.estimatedCost">
                {{ format.cost(summary().totalCostUsd) }}
              </span>
            }
          </div>

          <button
            type="button"
            class="nf-exec-btn nf-exec-btn--ghost"
            (click)="clear()"
            [title]="t.clearExecution"
            [attr.aria-label]="t.clearExecution"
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
  protected readonly t = injectNFlowMessages();
  protected readonly format = injectNFlowFormat();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly Math = Math;

  /** Anchor point for this panel within the viewport. */
  readonly position = input<NFlowPanelPosition>('bottom-center');
  /** Milliseconds between consecutive events during automatic playback. */
  readonly stepIntervalMs = input(650, { transform: numberAttribute });

  protected readonly isPlaying = signal(false);
  protected readonly speed = signal<number>(SPEEDS[0]);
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
      return this.store.activeTrace()?.name ?? this.t.executionTrace;
    }
    if (evt.label) {
      return evt.label;
    }
    if (evt.kind === 'node-status' && evt.nodeId) {
      return this.t.nodeStep(
        this.store.nodeLabel(evt.nodeId),
        this.t.status[evt.status ?? 'running'],
      );
    }
    if (evt.kind === 'edge-transfer' && evt.edgeId) {
      const edge = this.store.edges().find((item) => item.id === evt.edgeId);
      return this.t.edgeStep(edge ? this.store.edgeLabel(edge) : evt.edgeId);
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
    if (this.canStepBack()) {
      this.store.seekExecutionStep(this.stepIndex() - 1);
    }
  }

  protected stepForward(): void {
    this.stopPlayback();
    if (this.canStepForward()) {
      this.store.seekExecutionStep(this.stepIndex() + 1);
    }
  }

  protected togglePlay(): void {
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

    this.startPlayback();
  }

  protected changeSpeed(): void {
    const index = SPEEDS.indexOf(this.speed() as (typeof SPEEDS)[number]);
    this.speed.set(SPEEDS[(index + 1) % SPEEDS.length]);
    if (this.isPlaying()) {
      this.stopPlayback();
      this.startPlayback();
    }
  }

  private startPlayback(): void {
    this.isPlaying.set(true);
    this.playbackTimer = setInterval(
      () => {
        const next = this.stepIndex() + 1;
        if (next < this.totalSteps()) {
          this.store.seekExecutionStep(next);
        }
        if (next >= this.totalSteps() - 1) {
          this.stopPlayback();
        }
      },
      Math.max(80, Math.max(150, this.stepIntervalMs()) / this.speed()),
    );
  }

  protected clear(): void {
    this.stopPlayback();
    focusCanvas(this.host.nativeElement);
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
