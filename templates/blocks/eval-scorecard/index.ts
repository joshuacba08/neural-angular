import { Component, input, output } from '@angular/core';
import { NBadge, NButton, NCard, NIcon } from '@neuralangular/angular-ui';
import {
  EvalScorecardPresenter,
  type EvalCase,
} from './eval-scorecard.presenter';
export * from './eval-scorecard.presenter';

@Component({
  selector: 'n-eval-scorecard',
  imports: [NBadge, NButton, NCard, NIcon],
  styleUrl: '../shared/workspace.css',
  styles: `
    .metrics {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 12px;
      margin-bottom: 18px;
    }
    .metric-card {
      padding: 16px 18px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-text-1) 2.5%, transparent);
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .metric-card strong {
      font-size: 30px;
      font-weight: 800;
      letter-spacing: -0.045em;
      line-height: 1.05;
      font-variant-numeric: tabular-nums;
      color: var(--n-text-1);
    }
    .case-note {
      margin-top: 16px;
      padding: 14px 16px;
      border-radius: 12px;
      border: 1px solid color-mix(in srgb, var(--n-color-primary) 35%, var(--n-border-1));
      background: color-mix(in srgb, var(--n-color-primary) 6%, transparent);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
  `,
  templateUrl: './eval-scorecard.html',
})
export class ModelEvalScorecard {
  readonly candidateLabel = input('Gemini 2.5 Pro · v2.4');
  readonly baselineLabel = input('Baseline · v2.3');
  readonly cases = input.required<readonly EvalCase[]>();
  readonly approved = output<string>();

  readonly presenter = new EvalScorecardPresenter(this.cases);
  readonly filters = ['All', 'Passed', 'Regressed'] as const;
}
