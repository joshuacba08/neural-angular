import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { NAIPipeline, NBadge, NEmptyState } from '@neuralangular/angular-ui';

/** One step of an agent run, as your backend reports it. */
export interface AgentStep {
  id: string;
  tool: string;
  summary: string;
  state: 'waiting' | 'working' | 'done' | 'failed';
  /** From 0 to 100, when the tool reports it. */
  progress?: number;
}

const STATUS_OF = {
  waiting: 'pending',
  working: 'running',
  done: 'success',
  failed: 'error',
} as const;

@Component({
  selector: 'app-agent-run',
  imports: [NAIPipeline, NBadge, NEmptyState],
  template: `
    @if (steps().length === 0) {
      <n-empty-state
        title="No steps yet"
        description="The agent has not started."
      />
    } @else {
      <p aria-live="polite">
        @if (failed()) {
          <n-badge variant="danger">Failed</n-badge>
        } @else if (finished()) {
          <n-badge variant="success">Finished</n-badge>
        } @else {
          <n-badge variant="info">Running</n-badge>
        }
      </p>
      <n-ai-pipeline label="Agent run" [steps]="pipeline()" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AgentRun {
  readonly steps = input.required<readonly AgentStep[]>();

  protected readonly pipeline = computed(() =>
    this.steps().map(({ id, tool, summary, state, progress }) => ({
      id,
      title: tool,
      description: summary,
      status: STATUS_OF[state],
      progress,
    })),
  );
  protected readonly failed = computed(() =>
    this.steps().some(({ state }) => state === 'failed'),
  );
  protected readonly finished = computed(() =>
    this.steps().every(({ state }) => state === 'done'),
  );
}
