import { formatCurrency, getCurrencySymbol } from '@angular/common';
import {
  Component,
  computed,
  inject,
  input,
  LOCALE_ID,
  output,
} from '@angular/core';
import {
  NBadge,
  NButton,
  NCard,
  NIcon,
  NSelectButton,
  NSwitch,
} from '@neuralangular/angular-ui';
import {
  SubscriptionBuilderStore,
  type SeatPricing,
  type SubscriptionAddon,
  type SubscriptionConfig,
} from './subscription-builder.store';
export * from './subscription-builder.store';

@Component({
  selector: 'n-subscription-builder',
  imports: [NBadge, NButton, NCard, NIcon, NSelectButton, NSwitch],
  styleUrl: '../shared/workspace.css',
  styles: `
    .builder-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(250px, 0.9fr);
      gap: 18px;
      align-items: start;
    }
    .choices {
      display: grid;
      gap: 10px;
    }
    .choice {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px 16px;
      border: 1px solid var(--n-border-1);
      border-radius: 14px;
    }
    .choice > div:not(.qty) {
      flex: 1;
      min-width: 0;
    }
    .choice.selected {
      border-color: color-mix(in srgb, var(--n-color-primary) 50%, transparent);
      background: color-mix(in srgb, var(--n-color-primary) 7%, transparent);
    }
    .choice strong {
      font-size: 13px;
    }
    .addon-icon {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: color-mix(in srgb, var(--n-color-primary) 12%, transparent);
      color: var(--n-color-primary);
    }
    .summary {
      display: grid;
      gap: 12px;
      padding: 18px;
      border: 1px solid color-mix(in srgb, var(--n-color-primary) 35%, var(--n-border-1));
      border-radius: 16px;
      background: color-mix(in srgb, var(--n-color-primary) 5%, transparent);
    }
    .summary-price {
      color: var(--n-text-1);
      font-size: 32px;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.03em;
      line-height: 1.1;
    }
    .summary-price small {
      font-weight: 500;
      letter-spacing: 0;
    }
    .savings {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--n-color-success);
      font-weight: 600;
    }
    .summary .sum {
      padding: 12px 0;
      border-block: 1px solid var(--n-border-1);
    }
    @container (max-width: 640px) {
      .builder-grid {
        grid-template-columns: 1fr;
      }
      .addon-icon {
        display: none;
      }
    }
  `,
  templateUrl: './subscription-builder.html',
})
export class SubscriptionBuilder {
  readonly pricing = input.required<SeatPricing>();
  readonly addons = input<readonly SubscriptionAddon[]>([]);
  readonly currency = input('USD');
  readonly configured = output<SubscriptionConfig>();
  readonly store = new SubscriptionBuilderStore(this.addons, this.pricing);
  private readonly locale = inject(LOCALE_ID);

  readonly cycles = computed(() => {
    const discount = Math.round(this.pricing().annualDiscount * 100);
    return [
      { id: 'monthly', label: 'Monthly' },
      { id: 'annual', label: discount ? `Yearly (−${discount}%)` : 'Yearly' },
    ];
  });

  money(amount: number) {
    const symbol = getCurrencySymbol(this.currency(), 'narrow', this.locale);
    const digits = Number.isInteger(amount) ? '1.0-0' : '1.2-2';
    return formatCurrency(amount, this.locale, symbol, this.currency(), digits);
  }
}
