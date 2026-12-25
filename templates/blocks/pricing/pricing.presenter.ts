import { computed, signal, type Signal } from '@angular/core';

export type BillingCycle = 'monthly' | 'annual';

export interface PricingPlan {
  readonly id: string;
  readonly name: string;
  readonly tagline: string;
  readonly monthlyPrice: number;
  readonly annualPrice: number;
  readonly featured?: boolean;
  readonly badge?: string;
  readonly cta: string;
  readonly features: readonly string[];
}

export interface PlanSelection {
  readonly plan: PricingPlan;
  readonly billing: BillingCycle;
  readonly unitPrice: number;
}

export class PricingPresenter {
  readonly billing = signal<BillingCycle>('annual');
  readonly selectedId = signal<string | null>(null);

  readonly tiers = computed(() => {
    const cycle = this.billing();
    return this.plans().map((plan) => {
      const unitPrice =
        cycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;
      const savingsPercent =
        plan.monthlyPrice > 0
          ? Math.round(
              ((plan.monthlyPrice - plan.annualPrice) / plan.monthlyPrice) *
                100,
            )
          : 0;
      return {
        ...plan,
        unitPrice,
        savingsPercent,
        isSelected: this.selectedId() === plan.id,
      };
    });
  });

  readonly maxSavings = computed(() =>
    this.tiers().reduce((max, t) => Math.max(max, t.savingsPercent), 0),
  );

  constructor(private readonly plans: Signal<readonly PricingPlan[]>) {}

  setBilling(cycle: BillingCycle) {
    this.billing.set(cycle);
  }

  select(plan: PricingPlan): PlanSelection {
    this.selectedId.set(plan.id);
    const billing = this.billing();
    const unitPrice =
      billing === 'annual' ? plan.annualPrice : plan.monthlyPrice;
    return { plan, billing, unitPrice };
  }
}
