import { computed, linkedSignal, signal, type Signal } from '@angular/core';
import type { NIconName } from '@neuralangular/angular-ui';

export type SubscriptionBilling = 'monthly' | 'annual';

export interface SubscriptionAddon {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly monthlyPrice: number;
  readonly icon: NIconName;
  readonly badge?: string;
  /** Starts turned on. */
  readonly included?: boolean;
}

export interface SeatPricing {
  readonly monthlyPrice: number;
  readonly min: number;
  readonly max: number;
  /** Seats to start with. */
  readonly initial: number;
  /** Part of the price that yearly billing takes off, from 0 to 1. */
  readonly annualDiscount: number;
}

export interface SubscriptionConfig {
  readonly seats: number;
  readonly billing: SubscriptionBilling;
  readonly addonIds: readonly string[];
  readonly monthlyTotal: number;
  readonly annualSavings: number;
}

/** Rounds to cents, so that the lines on the screen add up to the total. */
function cents(amount: number) {
  return Math.round(amount * 100) / 100;
}

export class SubscriptionBuilderStore {
  private readonly billingState = signal<SubscriptionBilling>('annual');
  private readonly seatsState = linkedSignal(() => this.pricing().initial);
  private readonly selectedIds = linkedSignal(
    () =>
      new Set(
        this.addons()
          .filter((addon) => addon.included)
          .map((addon) => addon.id),
      ),
  );

  readonly billing = this.billingState.asReadonly();
  readonly seats = this.seatsState.asReadonly();
  readonly seatPrice = computed(() => this.price(this.pricing().monthlyPrice));
  readonly seatsTotal = computed(() => cents(this.seats() * this.seatPrice()));
  readonly selectedAddons = computed(() =>
    this.addons().filter((addon) => this.isSelected(addon.id)),
  );
  readonly monthlyTotal = computed(() =>
    cents(
      this.selectedAddons().reduce(
        (sum, addon) => sum + this.price(addon.monthlyPrice),
        this.seatsTotal(),
      ),
    ),
  );
  readonly annualSavings = computed(() => {
    const full = this.selectedAddons().reduce(
      (sum, addon) => sum + addon.monthlyPrice,
      this.seats() * this.pricing().monthlyPrice,
    );
    return cents((full - this.monthlyTotal()) * 12);
  });

  constructor(
    private readonly addons: Signal<readonly SubscriptionAddon[]>,
    private readonly pricing: Signal<SeatPricing>,
  ) {}

  /** The price of a month with the current billing. */
  price(monthlyPrice: number) {
    const discount =
      this.billing() === 'annual' ? this.pricing().annualDiscount : 0;
    return cents(monthlyPrice * (1 - discount));
  }

  setBilling(billing: SubscriptionBilling) {
    this.billingState.set(billing);
  }

  stepSeats(step: 1 | -1) {
    const { min, max } = this.pricing();
    this.seatsState.update((seats) =>
      Math.min(max, Math.max(min, seats + step)),
    );
  }

  isSelected(id: string) {
    return this.selectedIds().has(id);
  }

  toggleAddon(id: string, selected: boolean) {
    const next = new Set(this.selectedIds());
    if (selected) next.add(id);
    else next.delete(id);
    this.selectedIds.set(next);
  }

  snapshot(): SubscriptionConfig {
    return {
      seats: this.seats(),
      billing: this.billing(),
      addonIds: this.selectedAddons().map((addon) => addon.id),
      monthlyTotal: this.monthlyTotal(),
      annualSavings: this.annualSavings(),
    };
  }
}
