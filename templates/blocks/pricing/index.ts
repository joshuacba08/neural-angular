import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { NBadge, NButton, NCard, NIcon } from '@neuralangular/angular-ui';
import {
  PricingPresenter,
  type PlanSelection,
  type PricingPlan,
} from './pricing.presenter';
export * from './pricing.presenter';

@Component({
  selector: 'n-pricing-tiers',
  imports: [CurrencyPipe, NBadge, NButton, NCard, NIcon],
  styleUrl: '../shared/workspace.css',
  styles: `
    .tiers {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 225px), 1fr));
      gap: 16px;
      align-items: stretch;
    }
    .tier {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 16px;
      padding: 22px;
      border-radius: 16px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-text-1) 2%, transparent);
      transition: transform 0.2s cubic-bezier(0.2, 0, 0, 1), border-color 0.2s ease;
    }
    .tier:hover {
      transform: translateY(-2px);
    }
    .tier.is-featured {
      border-color: var(--n-color-primary);
      background:
        radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--n-color-primary) 16%, transparent), transparent 65%),
        color-mix(in srgb, var(--n-text-1) 3%, transparent);
      box-shadow:
        inset 0 2px 0 var(--n-color-primary),
        0 18px 40px -18px color-mix(in srgb, var(--n-color-primary) 42%, transparent);
    }
    .tier-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 4px;
    }
    .price-row {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }
    .price {
      font-size: 36px;
      font-weight: 800;
      letter-spacing: -0.05em;
      line-height: 1;
      font-variant-numeric: tabular-nums;
      color: var(--n-text-1);
    }
    .features {
      list-style: none;
      margin: 0;
      padding: 12px 0 0;
      border-top: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 13px;
      color: var(--n-text-2);
      flex: 1;
    }
    .features li {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .features n-icon {
      color: var(--n-color-primary);
    }
  `,
  templateUrl: './pricing.html',
})
export class PricingTiers {
  readonly plans = input.required<readonly PricingPlan[]>();
  readonly currency = input('USD');
  readonly selected = output<PlanSelection>();
  readonly presenter = new PricingPresenter(this.plans);

  choose(plan: PricingPlan) {
    this.selected.emit(this.presenter.select(plan));
  }
}
