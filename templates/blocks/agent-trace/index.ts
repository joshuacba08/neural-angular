import { Component, input, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { NBadge, NButton, NCard, NIcon } from '@neuralangular/angular-ui';
import { AgentTraceStore, type TraceStep } from './agent-trace.store';
export * from './agent-trace.store';

@Component({
  selector: 'n-agent-trace',
  imports: [DecimalPipe, NBadge, NButton, NCard, NIcon],
  styleUrl: '../shared/workspace.css',
  styles: `
    .trace-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
      gap: 16px;
      align-items: start;
    }
    .timeline {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .step-btn {
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 7px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-text-1) 2%, transparent);
      color: var(--n-text-1);
      font: inherit;
      cursor: pointer;
      text-align: left;
      transition: border-color 0.14s ease, background 0.14s ease, transform 0.14s ease;
    }
    .step-btn:hover {
      border-color: color-mix(in srgb, var(--n-color-primary) 45%, var(--n-border-1));
    }
    .step-btn.is-active {
      border-color: var(--n-color-primary);
      background: color-mix(in srgb, var(--n-color-primary) 13%, transparent);
      box-shadow: 0 8px 20px -12px color-mix(in srgb, var(--n-color-primary) 55%, transparent);
    }
    .step-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-variant-numeric: tabular-nums;
    }
    .latency-track {
      height: 4px;
      border-radius: 99px;
      background: var(--n-border-1);
      overflow: hidden;
    }
    .latency-bar {
      height: 100%;
      border-radius: 99px;
      background: var(--n-color-primary);
    }
    .inspector {
      padding: 16px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    pre {
      margin: 0;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-border-1) 25%, transparent);
      font-family: monospace;
      font-size: 12px;
      overflow-x: auto;
      white-space: pre-wrap;
      color: var(--n-text-1);
    }
    @container (max-width: 600px) {
      .trace-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
  templateUrl: './agent-trace.html',
})
export class AgentRunTrace {
  readonly runId = input('run_8f2a9c');
  readonly steps = input.required<readonly TraceStep[]>();
  readonly stepInspected = output<TraceStep>();
  readonly store = new AgentTraceStore(this.steps);

  inspect(step: TraceStep) {
    this.store.select(step.id);
    this.stepInspected.emit(step);
  }
}
