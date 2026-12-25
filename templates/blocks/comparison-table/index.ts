import { Component, inject, input, OnChanges, output } from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NIcon,
  NSwitch,
} from '@neuralangular/angular-ui';
import {
  ComparisonPresenter,
  type ComparisonCell,
  type ComparisonRow,
} from './comparison-table.presenter';
export * from './comparison-table.presenter';

@Component({
  selector: 'n-comparison-matrix',
  imports: [NBadge, NButton, NCard, NIcon, NSwitch],
  providers: [ComparisonPresenter],
  styleUrl: '../shared/workspace.css',
  styles: `
    .matrix-controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }
    .diff-toggle {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--n-text-2);
    }
    .matrix-wrap {
      overflow-x: auto;
      border: 1px solid var(--n-border-1);
      border-radius: 14px;
    }
    table.matrix {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    table.matrix th,
    table.matrix td {
      padding: 12px 14px;
      text-align: left;
      border-bottom: 1px solid var(--n-border-1);
      vertical-align: middle;
    }
    table.matrix tr:last-child td {
      border-bottom: none;
    }
    table.matrix th {
      font-size: 12px;
      font-weight: 600;
      color: var(--n-text-2);
      background: color-mix(in srgb, var(--n-text-1) 2.5%, transparent);
    }
    table.matrix th.col-center,
    table.matrix td.col-center {
      text-align: center;
      width: 150px;
    }
    table.matrix th.col-neural,
    table.matrix td.col-neural {
      background: color-mix(in srgb, var(--n-color-primary) 8%, transparent);
      color: var(--n-text-1);
      font-weight: 600;
    }
    .feat-name {
      font-weight: 600;
      color: var(--n-text-1);
      display: block;
    }
    .feat-note {
      font-size: 11.5px;
      color: var(--n-text-2);
      display: block;
      margin-top: 2px;
    }
    .cell-ok {
      color: var(--n-color-success, #22c55e);
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .cell-no {
      color: color-mix(in srgb, var(--n-text-2) 55%, transparent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .cell-text {
      font-size: 12.5px;
      font-weight: 500;
    }
    .matrix-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px solid var(--n-border-1);
    }
    .matrix-summary {
      font-size: 13px;
      color: var(--n-text-2);
    }
    .matrix-summary strong {
      color: var(--n-text-1);
    }
    :host-context([data-n-theme='light']) table.matrix th.col-neural,
    :host-context([data-n-theme='light']) table.matrix td.col-neural {
      background: color-mix(in srgb, var(--n-color-primary) 6%, #ffffff);
    }
  `,
  templateUrl: './comparison-table.html',
})
export class ComparisonMatrix implements OnChanges {
  readonly rows = input.required<readonly ComparisonRow[]>();
  readonly ctaClicked = output<void>();
  readonly presenter = inject(ComparisonPresenter);

  ngOnChanges() {
    this.presenter.load(this.rows());
  }

  isBool(value: ComparisonCell): value is boolean {
    return typeof value === 'boolean';
  }
}
