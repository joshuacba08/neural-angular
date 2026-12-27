import { Component, input } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import {
  NCard,
  NProgressRing,
  NSelectButton,
  NStatCard,
  NEmptyState,
} from '@neuralangular/angular-ui';
import { SalesPresenter, type DailySales } from './analytics.presenter';
export * from './analytics.presenter';

@Component({
  selector: 'n-sales-overview',
  imports: [
    NCard,
    NProgressRing,
    NSelectButton,
    NStatCard,
    NEmptyState,
    CurrencyPipe,
    DecimalPipe,
  ],
  styleUrl: '../shared/workspace.css',
  styles: `
    dl {
      margin: 0;
    }
    .line {
      margin-top: 14px;
    }
    dt {
      color: var(--n-text-2);
      font-size: 13.5px;
    }
    dd {
      margin: 0;
      font-size: 15.5px;
      font-weight: 650;
      font-variant-numeric: tabular-nums;
    }
  `,
  templateUrl: './analytics.html',
})
export class SalesOverview {
  readonly sales = input.required<readonly DailySales[]>();
  readonly title = input('Sales overview');
  readonly currency = input('USD');
  readonly report = new SalesPresenter(this.sales);
}
