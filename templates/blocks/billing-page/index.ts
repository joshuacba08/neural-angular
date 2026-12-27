import { Component, computed, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import {
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NIcon,
  NMessage,
  NProgress,
  NSelectButton,
} from '@neuralangular/angular-ui';
import { injectStepFocus } from '../shared/focus';
import {
  BillingStore,
  type BillingAccount,
  type BillingPlan,
  type InvoiceRecord,
} from './billing-page.store';
export * from './billing-page.store';

@Component({
  selector: 'n-billing-page',
  imports: [
    CurrencyPipe,
    NBadge,
    NButton,
    NCard,
    NEmptyState,
    NIcon,
    NMessage,
    NProgress,
    NSelectButton,
  ],
  styleUrl: '../shared/workspace.css',
  styles: `
    h1:focus {
      outline: none;
    }
    .change {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
      padding: 12px 14px;
      border: 1px solid var(--n-color-primary);
      border-radius: 12px;
      background: color-mix(in srgb, var(--n-color-primary) 8%, transparent);
    }
    .panel {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 16px;
      border: 1px solid var(--n-border-1);
      border-radius: 14px;
    }
    .section-title {
      margin: 22px 0 6px;
    }
  `,
  templateUrl: './billing-page.html',
})
export class BillingPage {
  readonly account = input.required<BillingAccount>();
  readonly plans = input.required<readonly BillingPlan[]>();
  readonly currency = input('USD');
  /** Saves the new plan. Reject to keep the old one and show an error. */
  readonly changePlan = input.required<
    (plan: BillingPlan) => void | Promise<void>
  >();
  readonly planChanged = output<BillingPlan>();
  readonly invoiceDownloaded = output<InvoiceRecord>();

  readonly store = new BillingStore(this.account, this.plans);

  constructor() {
    // The buttons to confirm go away when the plan changes.
    injectStepFocus(computed(() => this.store.plan()?.id));
  }

  async confirm() {
    const plan = await this.store.confirm(this.changePlan());
    if (plan) this.planChanged.emit(plan);
  }
}
