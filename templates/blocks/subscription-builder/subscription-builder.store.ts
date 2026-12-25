import { computed, Injectable, signal } from '@angular/core';
import type { NIconName } from '@neuralangular/angular-ui';

export type SubscriptionBilling = 'monthly' | 'annual';

export interface SubscriptionAddon {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly monthlyPrice: number;
  readonly icon: NIconName;
  readonly badge?: string;
}

export interface SubscriptionConfig {
  readonly seats: number;
  readonly billing: SubscriptionBilling;
  readonly addonIds: readonly string[];
  readonly monthlyTotal: number;
  readonly annualSavings: number;
}

const SEAT_MONTHLY = 25;
const ANNUAL_DISCOUNT = 0.2;

@Injectable()
export class SubscriptionBuilderStore {
  readonly seats = signal(12);
  readonly billing = signal<SubscriptionBilling>('annual');
  readonly addons = signal<readonly SubscriptionAddon[]>([]);
  readonly selectedIds = signal<readonly string[]>(['sso']);

  readonly seatUnitPrice = computed(() =>
    this.billing() === 'annual'
      ? Math.round(SEAT_MONTHLY * (1 - ANNUAL_DISCOUNT))
      : SEAT_MONTHLY,
  );

  readonly seatsMonthlyTotal = computed(
    () => this.seats() * this.seatUnitPrice(),
  );

  readonly selectedAddons = computed(() => {
    const active = new Set(this.selectedIds());
    return this.addons().filter((addon) => active.has(addon.id));
  });

  readonly addonsMonthlyTotal = computed(() =>
    this.selectedAddons().reduce(
      (sum, addon) => sum + this.effectiveAddonPrice(addon),
      0,
    ),
  );

  effectiveAddonPrice(addon: SubscriptionAddon): number {
    return this.billing() === 'annual'
      ? Math.round(addon.monthlyPrice * (1 - ANNUAL_DISCOUNT))
      : addon.monthlyPrice;
  }

  readonly monthlyTotal = computed(
    () => this.seatsMonthlyTotal() + this.addonsMonthlyTotal(),
  );

  readonly annualSavings = computed(() => {
    if (this.billing() !== 'annual') return 0;
    const rawSeats = this.seats() * SEAT_MONTHLY;
    const rawAddons = this.selectedAddons().reduce(
      (sum, addon) => sum + addon.monthlyPrice,
      0,
    );
    return (rawSeats + rawAddons - this.monthlyTotal()) * 12;
  });

  load(addons: readonly SubscriptionAddon[]) {
    this.addons.set(addons);
    const valid = new Set(addons.map((a) => a.id));
    this.selectedIds.update((ids) => ids.filter((id) => valid.has(id)));
  }

  setBilling(cycle: SubscriptionBilling) {
    this.billing.set(cycle);
  }

  stepSeats(delta: number) {
    this.setSeats(this.seats() + delta);
  }

  setSeats(next: number) {
    this.seats.set(Math.min(50, Math.max(5, next)));
  }

  isAddonSelected(id: string): boolean {
    return this.selectedIds().includes(id);
  }

  toggleAddon(id: string, checked: boolean) {
    this.selectedIds.update((ids) => {
      if (checked) {
        return ids.includes(id) ? ids : [...ids, id];
      }
      return ids.filter((item) => item !== id);
    });
  }

  snapshot(): SubscriptionConfig {
    return {
      seats: this.seats(),
      billing: this.billing(),
      addonIds: this.selectedIds(),
      monthlyTotal: this.monthlyTotal(),
      annualSavings: this.annualSavings(),
    };
  }
}
