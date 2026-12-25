import { computed, Injectable, signal } from '@angular/core';

export interface InvoiceRecord {
  readonly id: string;
  readonly date: string;
  readonly amount: number;
  readonly status: 'Paid' | 'Pending';
}

export interface BillingAccount {
  readonly plan: 'Starter' | 'Pro' | 'Enterprise';
  readonly seatsUsed: number;
  readonly seatLimit: number;
  readonly monthlyCost: number;
  readonly cardLast4: string;
  readonly renewalDate: string;
  readonly invoices: readonly InvoiceRecord[];
}

const PLAN_PRICES: Record<BillingAccount['plan'], { cost: number; seats: number }> = {
  Starter: { cost: 0, seats: 3 },
  Pro: { cost: 49, seats: 15 },
  Enterprise: { cost: 149, seats: 50 },
};

@Injectable()
export class BillingStore {
  readonly account = signal<BillingAccount>({
    plan: 'Pro',
    seatsUsed: 9,
    seatLimit: 15,
    monthlyCost: 49,
    cardLast4: '4242',
    renewalDate: 'May 1, 2026',
    invoices: [],
  });

  readonly seatPercent = computed(() => {
    const { seatsUsed, seatLimit } = this.account();
    return seatLimit > 0 ? Math.min(100, Math.round((seatsUsed / seatLimit) * 100)) : 0;
  });

  readonly plans: readonly BillingAccount['plan'][] = [
    'Starter',
    'Pro',
    'Enterprise',
  ];

  load(data: BillingAccount) {
    this.account.set(data);
  }

  switchPlan(plan: BillingAccount['plan']) {
    const spec = PLAN_PRICES[plan];
    this.account.update((current) => ({
      ...current,
      plan,
      monthlyCost: spec.cost,
      seatLimit: spec.seats,
    }));
  }
}
