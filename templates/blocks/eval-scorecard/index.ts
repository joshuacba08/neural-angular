import { Component, input, output } from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NIcon,
  NSelectButton,
  NStatCard,
  type NBadgeVariant,
} from '@neuralangular/angular-ui';
import {
  EvalScorecardPresenter,
  type EvalCase,
  type EvalOutcome,
} from './eval-scorecard.presenter';
export * from './eval-scorecard.presenter';

@Component({
  selector: 'n-eval-scorecard',
  imports: [
    NBadge,
    NButton,
    NCard,
    NEmptyState,
    NIcon,
    NSelectButton,
    NStatCard,
  ],
  styleUrl: '../shared/workspace.css',
  styles: `
    .grid {
      margin-bottom: 18px;
    }
    .note-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      min-height: var(--n-touch-target, 28px);
      padding: 4px 10px;
      border: 1px solid var(--n-border-1);
      border-radius: 99px;
      background: transparent;
      color: var(--n-text-1);
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }
    .note-btn:focus-visible {
      outline: 2px solid var(--n-color-primary);
      outline-offset: 2px;
    }
    .note {
      flex-basis: 100%;
      padding: 10px 14px;
      border-inline-start: 2px solid var(--n-color-primary);
      background: color-mix(in srgb, var(--n-color-primary) 6%, transparent);
    }
  `,
  templateUrl: './eval-scorecard.html',
})
export class ModelEvalScorecard {
  readonly candidateLabel = input('Candidate');
  readonly baselineLabel = input('Baseline');
  readonly latencyTargetMs = input(500);
  readonly cases = input.required<readonly EvalCase[]>();
  readonly approved = output<string>();

  readonly presenter = new EvalScorecardPresenter(this.cases);
  readonly tones: Record<EvalOutcome, NBadgeVariant> = {
    Passed: 'success',
    Fixed: 'info',
    Regressed: 'danger',
    Failed: 'warning',
  };
}
