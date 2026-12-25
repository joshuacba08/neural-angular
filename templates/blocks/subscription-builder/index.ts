import { Component, inject, input, OnChanges, output } from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NIcon,
  NSwitch,
} from '@neuralangular/angular-ui';
import {
  SubscriptionBuilderStore,
  type SubscriptionAddon,
  type SubscriptionConfig,
} from './subscription-builder.store';
export * from './subscription-builder.store';

@Component({
  selector: 'n-subscription-builder',
  imports: [NBadge, NButton, NCard, NIcon, NSwitch],
  providers: [SubscriptionBuilderStore],
  styleUrl: '../shared/workspace.css',
  styles: `
    .builder-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(250px, 0.9fr);
      gap: 18px;
      align-items: start;
    }
    @media (max-width: 720px) {
      .builder-grid {
        grid-template-columns: 1fr;
      }
    }
    .seat-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 14px 16px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      background: color-mix(in srgb, var(--n-text-1) 2.5%, transparent);
      margin-bottom: 14px;
    }
    .seat-stepper {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    .seat-count {
      min-width: 44px;
      text-align: center;
      font-size: 18px;
      font-weight: 700;
      color: var(--n-text-1);
      font-variant-numeric: tabular-nums;
    }
    .addon-list {
      display: grid;
      gap: 10px;
    }
    .addon-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid var(--n-border-1);
      transition: border-color 0.16s ease, background-color 0.16s ease;
    }
    .addon-row.selected {
      border-color: color-mix(in srgb, var(--n-color-primary) 50%, transparent);
      background: color-mix(in srgb, var(--n-color-primary) 7%, transparent);
    }
    .addon-lead {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }
    .addon-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: grid;
      place-items: center;
      flex-shrink: 0;
      background: color-mix(in srgb, var(--n-color-primary) 12%, transparent);
      color: var(--n-color-primary);
    }
    .addon-title {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--n-text-1);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .addon-desc {
      margin: 2px 0 0;
      font-size: 12px;
      color: var(--n-text-2);
    }
    .addon-right {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-shrink: 0;
    }
    .addon-price {
      font-size: 13px;
      font-weight: 600;
      color: var(--n-text-1);
      font-variant-numeric: tabular-nums;
    }
    .summary-card {
      padding: 18px;
      border-radius: 16px;
      border: 1px solid color-mix(in srgb, var(--n-color-primary) 35%, var(--n-border-1));
      background:
        radial-gradient(
          110% 90% at 100% 0%,
          color-mix(in srgb, var(--n-color-primary) 13%, transparent),
          transparent 65%
        ),
        color-mix(in srgb, var(--n-text-1) 2.5%, transparent);
      display: grid;
      gap: 12px;
    }
    .summary-price {
      font-size: 32px;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: var(--n-text-1);
      font-variant-numeric: tabular-nums;
      line-height: 1.1;
    }
    .summary-price small {
      font-size: 13px;
      font-weight: 500;
      color: var(--n-text-2);
    }
    .summary-lines {
      display: grid;
      gap: 8px;
      padding: 12px 0;
      border-top: 1px solid var(--n-border-1);
      border-bottom: 1px solid var(--n-border-1);
      font-size: 13px;
    }
    .summary-line {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      color: var(--n-text-2);
    }
    .summary-line strong {
      color: var(--n-text-1);
      font-variant-numeric: tabular-nums;
    }
    .savings-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      color: var(--n-color-success, #22c55e);
    }
    :host-context([data-n-theme='light']) .summary-card {
      background:
        radial-gradient(
          110% 90% at 100% 0%,
          color-mix(in srgb, var(--n-color-primary) 9%, transparent),
          transparent 65%
        ),
        #f8fafc;
    }
  `,
  templateUrl: './subscription-builder.html',
})
export class SubscriptionBuilder implements OnChanges {
  readonly addons = input.required<readonly SubscriptionAddon[]>();
  readonly configured = output<SubscriptionConfig>();
  readonly store = inject(SubscriptionBuilderStore);

  ngOnChanges() {
    this.store.load(this.addons());
  }

  confirm() {
    this.configured.emit(this.store.snapshot());
  }
}
