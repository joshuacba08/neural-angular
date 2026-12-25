import { Component, inject, input, OnChanges, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { NBadge, NButton, NCard } from '@neuralangular/angular-ui';
import {
  BillingStore,
  type BillingAccount,
  type InvoiceRecord,
} from './billing-page.store';
export * from './billing-page.store';

@Component({
  selector: 'n-billing-page',
  imports: [CurrencyPipe, NBadge, NButton, NCard],
  providers: [BillingStore],
  styleUrl: '../shared/workspace.css',
  styles: `
    .overview {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
      gap: 14px;
      margin-bottom: 18px;
    }
    .panel {
      padding: 16px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .bar {
      height: 8px;
      border-radius: 99px;
      background: var(--n-border-1);
      overflow: hidden;
    }
    .bar-fill {
      height: 100%;
      background: var(--n-color-primary);
      border-radius: 99px;
    }
    .section-title {
      margin: 18px 0 8px;
    }
  `,
  templateUrl: './billing-page.html',
})
export class BillingPage implements OnChanges {
  readonly account = input.required<BillingAccount>();
  readonly currency = input('USD');
  readonly planChanged = output<BillingAccount['plan']>();
  readonly invoiceDownloaded = output<InvoiceRecord>();

  readonly store = inject(BillingStore);

  ngOnChanges() {
    this.store.load(this.account());
  }

  selectPlan(plan: BillingAccount['plan']) {
    this.store.switchPlan(plan);
    this.planChanged.emit(plan);
  }
}
