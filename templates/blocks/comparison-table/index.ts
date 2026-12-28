import { Component, input, output } from '@angular/core';
import {
  NButton,
  NCard,
  NEmptyState,
  NIcon,
  NSelectButton,
  NSwitch,
} from '@neuralangular/angular-ui';
import {
  ComparisonPresenter,
  type ComparisonColumn,
  type ComparisonRow,
} from './comparison-table.presenter';
export * from './comparison-table.presenter';

@Component({
  selector: 'n-comparison-matrix',
  imports: [NButton, NCard, NEmptyState, NIcon, NSelectButton, NSwitch],
  styleUrl: '../shared/workspace.css',
  styles: `
    .matrix-wrap {
      overflow-x: auto;
      margin-top: 14px;
      border: 1px solid var(--n-border-1);
      border-radius: 14px;
    }
    .matrix-wrap:focus-visible {
      outline: 2px solid var(--n-color-primary);
      outline-offset: 2px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th,
    td {
      min-width: 96px;
      padding: 12px 14px;
      border-bottom: 1px solid var(--n-border-1);
      color: var(--n-text-1);
      text-align: start;
    }
    tbody tr:last-child > * {
      border-bottom: 0;
    }
    th[scope='row'] {
      min-width: 190px;
      font-weight: 620;
    }
    th small {
      display: block;
      font-weight: 400;
    }
    .cell {
      text-align: center;
    }
    .is-main {
      background: color-mix(in srgb, var(--n-color-primary) 9%, transparent);
      font-weight: 650;
    }
    .yes {
      color: var(--n-color-success);
    }
    .no {
      color: var(--n-text-2);
    }
    @container (max-width: 600px) {
      th[scope='row'] {
        min-width: 130px;
      }
      th small {
        display: none;
      }
    }
  `,
  templateUrl: './comparison-table.html',
})
export class ComparisonMatrix {
  readonly rows = input.required<readonly ComparisonRow[]>();
  /** The options to compare. The first one stands out. */
  readonly columns = input.required<readonly ComparisonColumn[]>();
  readonly title = input('Compare');
  readonly subtitle = input('');
  readonly actionLabel = input('Get started');
  readonly ctaClicked = output<void>();
  readonly presenter = new ComparisonPresenter(this.rows, this.columns);
}
