import { computed, linkedSignal, signal, type Signal } from '@angular/core';

export interface CartItem {
  readonly id: string;
  readonly name: string;
  readonly variant: string;
  readonly unitPrice: number;
  readonly quantity: number;
  readonly image?: string;
}

export interface CartPromo {
  readonly code: string;
  /** Part of the price to take off, from 0 to 1. */
  readonly rate: number;
}

export interface CartRates {
  readonly tax: number;
  readonly shipping: number;
  /** Orders from this amount have free shipping. */
  readonly freeShippingFrom: number;
}

export type CartAction =
  | { type: 'increment'; id: string }
  | { type: 'decrement'; id: string }
  | { type: 'remove'; id: string };

export interface CartSnapshot {
  readonly items: readonly CartItem[];
  readonly promoCode: string | null;
  readonly subtotal: number;
  readonly discount: number;
  readonly shipping: number;
  readonly tax: number;
  readonly total: number;
}

/** Rounds to cents, so that the lines on the screen add up to the total. */
function cents(amount: number) {
  return Math.round(amount * 100) / 100;
}

export function cartReducer(
  items: readonly CartItem[],
  action: CartAction,
): readonly CartItem[] {
  if (action.type === 'remove')
    return items.filter((item) => item.id !== action.id);
  const step = action.type === 'increment' ? 1 : -1;
  return items.map((item) =>
    item.id === action.id
      ? { ...item, quantity: Math.max(1, item.quantity + step) }
      : item,
  );
}

export function cartTotals(
  items: readonly CartItem[],
  promo: CartPromo | null,
  rates: CartRates,
): CartSnapshot {
  const subtotal = cents(
    items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
  );
  const discount = cents(subtotal * (promo?.rate ?? 0));
  const net = cents(subtotal - discount);
  const free = !items.length || net >= rates.freeShippingFrom;
  const shipping = free ? 0 : rates.shipping;
  const tax = cents(net * rates.tax);
  return {
    items,
    promoCode: promo?.code ?? null,
    subtotal,
    discount,
    shipping,
    tax,
    total: cents(net + shipping + tax),
  };
}

export class CartStore {
  private readonly itemsState = linkedSignal(() => this.saved());
  private readonly promoState = signal<CartPromo | null>(null);
  private readonly codeState = signal('');
  private readonly errorState = signal('');
  private readonly checkingState = signal(false);

  readonly items = this.itemsState.asReadonly();
  readonly promo = this.promoState.asReadonly();
  readonly code = this.codeState.asReadonly();
  readonly promoError = this.errorState.asReadonly();
  readonly checking = this.checkingState.asReadonly();
  readonly itemCount = computed(() =>
    this.items().reduce((sum, item) => sum + item.quantity, 0),
  );
  readonly snapshot = computed(() =>
    cartTotals(this.items(), this.promo(), this.rates()),
  );
  /** What is left to get free shipping. */
  readonly untilFreeShipping = computed(() => {
    const { subtotal, discount } = this.snapshot();
    return cents(
      Math.max(0, this.rates().freeShippingFrom - (subtotal - discount)),
    );
  });

  constructor(
    private readonly saved: Signal<readonly CartItem[]>,
    private readonly rates: Signal<CartRates>,
  ) {}

  dispatch(action: CartAction) {
    this.itemsState.update((items) => cartReducer(items, action));
  }

  writeCode(code: string) {
    this.codeState.set(code);
    this.errorState.set('');
  }

  /** `find` returns the discount of a code, or null if it is not valid. */
  async applyPromo(find: (code: string) => Promise<CartPromo | null>) {
    const code = this.code().trim();
    if (this.checking()) return false;
    if (!code) {
      this.errorState.set('Enter a code.');
      return false;
    }
    this.checkingState.set(true);
    this.errorState.set('');
    try {
      const promo = await find(code);
      if (!promo) {
        this.errorState.set('This code is not valid.');
        return false;
      }
      this.promoState.set(promo);
      this.codeState.set('');
      return true;
    } catch {
      this.errorState.set('Could not check the code. Please try again.');
      return false;
    } finally {
      this.checkingState.set(false);
    }
  }

  clearPromo() {
    this.promoState.set(null);
  }
}
