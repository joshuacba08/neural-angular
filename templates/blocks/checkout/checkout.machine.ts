import { computed, linkedSignal, signal, type Signal } from '@angular/core';

export type CheckoutStep = 'shipping' | 'review' | 'done';

export interface CheckoutAddress {
  readonly fullName: string;
  readonly street: string;
  readonly city: string;
}

export interface DeliveryOption {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly price: number;
}

export interface CheckoutOrder {
  readonly address: CheckoutAddress;
  readonly delivery: DeliveryOption;
  readonly subtotal: number;
  readonly total: number;
}

const REQUIRED: CheckoutAddress = {
  fullName: 'Enter your name.',
  street: 'Enter your street and number.',
  city: 'Enter your city.',
};

export class CheckoutMachine {
  private readonly stepState = signal<CheckoutStep>('shipping');
  private readonly addressState = linkedSignal(() => this.saved());
  private readonly deliveryId = signal('');
  private readonly checked = signal(false);
  private readonly placingState = signal(false);
  private readonly errorState = signal('');

  readonly step = this.stepState.asReadonly();
  readonly address = this.addressState.asReadonly();
  readonly placing = this.placingState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly delivery = computed(
    () =>
      this.deliveries().find((item) => item.id === this.deliveryId()) ??
      this.deliveries()[0],
  );
  readonly total = computed(
    () => this.subtotal() + (this.delivery()?.price ?? 0),
  );
  readonly complete = computed(() =>
    Object.values(this.address()).every((value) => value.trim()),
  );

  constructor(
    private readonly saved: Signal<CheckoutAddress>,
    private readonly deliveries: Signal<readonly DeliveryOption[]>,
    private readonly subtotal: Signal<number>,
  ) {}

  /** The error of a field, once the person has tried to continue. */
  errorOf(field: keyof CheckoutAddress) {
    return this.checked() && !this.address()[field].trim()
      ? REQUIRED[field]
      : undefined;
  }

  edit(field: keyof CheckoutAddress, value: string) {
    this.addressState.update((address) => ({ ...address, [field]: value }));
  }

  selectDelivery(id: string) {
    this.deliveryId.set(id);
  }

  toReview() {
    this.checked.set(true);
    if (!this.complete()) return false;
    this.stepState.set('review');
    return true;
  }

  toShipping() {
    if (this.step() === 'review' && !this.placing())
      this.stepState.set('shipping');
  }

  /** Places the order once. Returns it, or null if it did not work. */
  async place(send: (order: CheckoutOrder) => Promise<void>) {
    const delivery = this.delivery();
    if (this.step() !== 'review' || this.placing() || !delivery) return null;
    const { fullName, street, city } = this.address();
    const order: CheckoutOrder = {
      address: {
        fullName: fullName.trim(),
        street: street.trim(),
        city: city.trim(),
      },
      delivery,
      subtotal: this.subtotal(),
      total: this.total(),
    };
    this.placingState.set(true);
    this.errorState.set('');
    try {
      await send(order);
      this.stepState.set('done');
      return order;
    } catch {
      this.errorState.set('We could not place your order. Please try again.');
      return null;
    } finally {
      this.placingState.set(false);
    }
  }
}
