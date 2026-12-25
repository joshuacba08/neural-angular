import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { NBadge, NButton, NCard, NEmptyState, NIcon } from '@neuralangular/angular-ui';
import {
  OrderHistoryModel,
  type CustomerOrder,
} from './order-history.model';
export * from './order-history.model';

@Component({
  selector: 'n-order-history',
  imports: [CurrencyPipe, NBadge, NButton, NCard, NEmptyState, NIcon],
  styleUrl: '../shared/workspace.css',
  styles: `
    .order-details {
      padding: 12px 14px;
      margin: 6px 0 10px;
      border-radius: 12px;
      border: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .order-items {
      margin: 0;
      padding-left: 18px;
      font-size: 13px;
      color: var(--n-text-2);
    }
  `,
  templateUrl: './order-history.html',
})
export class OrderHistory {
  readonly orders = input.required<readonly CustomerOrder[]>();
  readonly currency = input('USD');
  readonly reordered = output<CustomerOrder>();
  readonly model = new OrderHistoryModel(this.orders);
}
