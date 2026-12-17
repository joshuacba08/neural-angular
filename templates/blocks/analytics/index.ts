import { Component, input } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import {
  NButton,
  NCard,
  NProgressRing,
  NStatCard,
  NEmptyState,
} from '@neuralangular/angular-ui';
import { SalesPresenter, type DailySales } from './analytics.presenter';
export * from './analytics.presenter';

@Component({
  selector: 'n-sales-overview',
  imports: [
    NButton,
    NCard,
    NProgressRing,
    NStatCard,
    NEmptyState,
    CurrencyPipe,
    DecimalPipe,
  ],
  styleUrl: '../shared/workspace.css',
  templateUrl: './analytics.html',
})
export class SalesOverview {
  readonly sales = input.required<readonly DailySales[]>();
  readonly currency = input('USD');
  readonly report = new SalesPresenter(this.sales);
}
