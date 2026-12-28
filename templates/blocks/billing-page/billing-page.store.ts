import { computed, linkedSignal, signal, type Signal } from '@angular/core';

export interface InvoiceRecord {
  readonly id: string;
  readonly date: string;
  readonly amount: number;
  readonly status: 'Paid' | 'Pending';
}

export interface BillingPlan {
  readonly id: string;
  readonly name: string;
  readonly monthlyCost: number;
  readonly seats: number;
}

export interface BillingAccount {
  readonly planId: string;
  readonly seatsUsed: number;
  readonly renewalDate: string;
  /** Text for the saved card, such as "Visa •••• 4242". */
  readonly paymentMethod: string;
  readonly invoices: readonly InvoiceRecord[];
}

export class BillingStore {
  private readonly planId = linkedSignal(() => this.account().planId);
  private readonly choiceId = linkedSignal(() => this.planId());
  private readonly savingState = signal(false);
  private readonly errorState = signal('');

  readonly saving = this.savingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly plan = computed(() => this.find(this.planId()));
  readonly choice = computed(() => this.find(this.choiceId()));
  /** The plan that the person looks at, if it is not the one they have. */
  readonly change = computed(() => {
    const choice = this.choice();
    if (!choice || choice.id === this.planId()) return null;
    const extraSeats = this.account().seatsUsed - choice.seats;
    return { plan: choice, extraSeats: Math.max(0, extraSeats) };
  });

  constructor(
    private readonly account: Signal<BillingAccount>,
    private readonly plans: Signal<readonly BillingPlan[]>,
  ) {}

  choose(id: string) {
    this.errorState.set('');
    this.choiceId.set(id);
  }

  cancel() {
    this.choose(this.planId());
  }

  /** Saves the chosen plan. Returns it, or null if nothing changed. */
  async confirm(save: (plan: BillingPlan) => void | Promise<void>) {
    const change = this.change();
    if (!change || change.extraSeats || this.saving()) return null;
    this.savingState.set(true);
    this.errorState.set('');
    try {
      await save(change.plan);
      this.planId.set(change.plan.id);
      return change.plan;
    } catch {
      this.errorState.set('Your plan did not change. Please try again.');
      return null;
    } finally {
      this.savingState.set(false);
    }
  }

  private find(id: string) {
    return this.plans().find((plan) => plan.id === id);
  }
}
