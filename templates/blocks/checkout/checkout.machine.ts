import { computed, Injectable, signal } from '@angular/core';

export type CheckoutStep = 'shipping' | 'payment' | 'confirmed';
export type DeliveryOption = 'standard' | 'express';

export interface CheckoutOrder {
  readonly fullName: string;
  readonly address: string;
  readonly city: string;
  readonly delivery: DeliveryOption;
  readonly subtotal: number;
  readonly shipping: number;
  readonly total: number;
}

@Injectable()
export class CheckoutMachine {
  readonly step = signal<CheckoutStep>('shipping');
  readonly fullName = signal('Sofia Rocha');
  readonly address = signal('420 Market St, Suite 800');
  readonly city = signal('San Francisco, CA');
  readonly delivery = signal<DeliveryOption>('standard');
  readonly subtotal = signal(205);

  readonly shippingCost = computed(() =>
    this.delivery() === 'express' ? 18 : 0,
  );

  readonly total = computed(() => this.subtotal() + this.shippingCost());

  readonly shippingValid = computed(
    () =>
      this.fullName().trim().length > 1 &&
      this.address().trim().length > 4 &&
      this.city().trim().length > 1,
  );

  setSubtotal(amount: number) {
    this.subtotal.set(amount);
  }

  continueToPayment() {
    if (this.shippingValid()) {
      this.step.set('payment');
    }
  }

  backToShipping() {
    this.step.set('shipping');
  }

  placeOrder(): CheckoutOrder {
    this.step.set('confirmed');
    return {
      fullName: this.fullName().trim(),
      address: this.address().trim(),
      city: this.city().trim(),
      delivery: this.delivery(),
      subtotal: this.subtotal(),
      shipping: this.shippingCost(),
      total: this.total(),
    };
  }

  reset() {
    this.step.set('shipping');
  }
}
