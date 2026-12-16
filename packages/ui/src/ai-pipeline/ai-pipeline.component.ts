import {
  AfterContentChecked,
  AfterContentInit,
  booleanAttribute,
  Component,
  ContentChildren,
  QueryList,
  input,
} from '@angular/core';

import { NIcon } from '../icon/icon.component.js';
import type { NAIPipelineStep as NAIPipelineStepModel } from '../ai/ai.types.js';
import { NAIPipelineStep } from './ai-pipeline-step.component.js';
import type {
  NAIPipelineDensity,
  NAIPipelineOrientation,
} from './ai-pipeline.types.js';

/**
 * Shows the steps of an AI job, such as a generation or an agent run, with
 * their status and progress.
 */
@Component({
  selector: 'n-ai-pipeline',
  standalone: true,
  imports: [NAIPipelineStep, NIcon],
  template: `
    @if (label()) {
      <div class="n-ai-pipeline__heading">
        <n-icon name="component" size="xs" />
        <span>{{ label() }}</span>
      </div>
    }

    <ol
      class="n-ai-pipeline"
      role="list"
      [class.n-ai-pipeline--vertical]="orientation() === 'vertical'"
      [class.n-ai-pipeline--horizontal]="orientation() === 'horizontal'"
      [class.n-ai-pipeline--compact]="density() === 'compact'"
    >
      @if (steps().length > 0) {
        @for (step of steps(); track step.id ?? step.title ?? $index; let isLast = $last) {
          <n-ai-pipeline-step
            [title]="step.title"
            [description]="step.description"
            [icon]="step.icon"
            [status]="step.status ?? 'pending'"
            [progress]="step.progress"
            [metadata]="step.metadata"
            [orientation]="orientation()"
            [density]="density()"
            [showProgress]="showProgress()"
            [showStatus]="showStatus()"
            [showConnector]="!isLast"
          />
        }
      } @else {
        <ng-content />
      }
    </ol>
  `,
  styles: [
    `
      :host {
        display: block;
      }

      .n-ai-pipeline__heading {
        display: flex;
        align-items: center;
        gap: 5px;
        margin-bottom: 8px;
        color: var(--n-text-3);
        font-size: 0.59375rem;
        font-weight: var(--n-font-weight-bold);
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      .n-ai-pipeline {
        display: grid;
        gap: var(--n-space-4);
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .n-ai-pipeline--compact {
        gap: var(--n-space-3);
      }

      .n-ai-pipeline--horizontal {
        display: flex;
        align-items: flex-start;
        gap: 0;
      }
    `,
  ],
})
export class NAIPipeline implements AfterContentInit, AfterContentChecked {
  @ContentChildren(NAIPipelineStep)
  private readonly projectedSteps?: QueryList<NAIPipelineStep>;

  /** Heading above the steps. */
  readonly label = input<string | undefined>(undefined);
  /** Steps to show, in order, each with its status. */
  readonly steps = input<readonly NAIPipelineStepModel[]>([]);
  /** Inspector rail or compact job-card layout. */
  readonly orientation = input<NAIPipelineOrientation>('vertical');
  /** Spacing between steps. */
  readonly density = input<NAIPipelineDensity>('comfortable');
  /** Shows a progress bar on running steps that report progress. */
  readonly showProgress = input(true, { transform: booleanAttribute });
  /** Shows the status badge of each step. */
  readonly showStatus = input(true, { transform: booleanAttribute });

  ngAfterContentInit(): void {
    this.syncProjectedSteps();
  }

  ngAfterContentChecked(): void {
    this.syncProjectedSteps();
  }

  private syncProjectedSteps(): void {
    const steps = this.projectedSteps?.toArray() ?? [];

    steps.forEach((step, index) => {
      step.applyPipelineContext({
        orientation: this.orientation(),
        density: this.density(),
        showProgress: this.showProgress(),
        showStatus: this.showStatus(),
        showConnector: index < steps.length - 1,
      });
    });
  }
}
