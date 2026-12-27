import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import {
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NIcon,
  NSelectButton,
  type NBadgeVariant,
} from '@neuralangular/angular-ui';
import {
  OrderHistoryModel,
  type CustomerOrder,
  type OrderStatus,
} from './order-history.model';
export * from './order-history.model';

@Component({
  selector: 'n-order-history',
  imports: [
    CurrencyPipe,
    NBadge,
    NButton,
    NCard,
    NEmptyState,
    NIcon,
    NSelectButton,
  ],
  styleUrl: '../shared/workspace.css',
  styles: `
    .details-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      min-height: var(--n-touch-target, 30px);
      padding: 4px 10px;
      border: 1px solid var(--n-border-1);
      border-radius: 99px;
      background: transparent;
      color: var(--n-text-1);
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }
    .details-btn:focus-visible {
      outline: 2px solid var(--n-color-primary);
      outline-offset: 2px;
    }
    .order-details {
      flex-basis: 100%;
      padding: 12px 14px;
      border: 1px solid var(--n-border-1);
      border-radius: 12px;
    }
    .order-details ul {
      margin: 6px 0 0;
      padding-inline-start: 18px;
      color: var(--n-text-2);
      font-size: 13px;
    }
  `,
  templateUrl: './order-history.html',
})
export class OrderHistory {
  readonly orders = input.required<readonly CustomerOrder[]>();
  readonly currency = input('USD');
  readonly reordered = output<CustomerOrder>();
  readonly model = new OrderHistoryModel(this.orders);
  readonly tones: Record<OrderStatus, NBadgeVariant> = {
    Processing: 'warning',
    'In transit': 'info',
    Delivered: 'success',
  };
}
