import { computed, Injectable, signal } from '@angular/core';

export interface CartItem {
  readonly id: string;
  readonly name: string;
  readonly variant: string;
  readonly unitPrice: number;
  readonly quantity: number;
  readonly image?: string;
}

export type CartAction =
  | { type: 'increment'; id: string }
  | { type: 'decrement'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'apply-promo'; code: string }
  | { type: 'clear-promo' };

export interface CartSnapshot {
  readonly items: readonly CartItem[];
  readonly promoCode: string | null;
  readonly subtotal: number;
  readonly discount: number;
  readonly shipping: number;
  readonly tax: number;
  readonly total: number;
}

const PROMO_RATES: Record<string, number> = {
  NEURAL20: 0.2,
  WELCOME10: 0.1,
};

@Injectable()
export class CartStore {
  readonly items = signal<readonly CartItem[]>([]);
  readonly promoCode = signal<string | null>(null);
  readonly promoError = signal('');
  readonly taxRate = signal(0.08);
  readonly freeShippingAt = 150;

  readonly itemCount = computed(() =>
    this.items().reduce((sum, item) => sum + item.quantity, 0),
  );

  readonly subtotal = computed(() =>
    this.items().reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
  );

  readonly discount = computed(() => {
    const code = this.promoCode();
    const rate = code ? (PROMO_RATES[code] ?? 0) : 0;
    return this.subtotal() * rate;
  });

  readonly shipping = computed(() => {
    const net = this.subtotal() - this.discount();
    if (net <= 0) return 0;
    return net >= this.freeShippingAt ? 0 : 12;
  });

  readonly tax = computed(() =>
    Math.max(0, this.subtotal() - this.discount()) * this.taxRate(),
  );

  readonly total = computed(
    () => this.subtotal() - this.discount() + this.shipping() + this.tax(),
  );

  readonly snapshot = computed<CartSnapshot>(() => ({
    items: this.items(),
    promoCode: this.promoCode(),
    subtotal: this.subtotal(),
    discount: this.discount(),
    shipping: this.shipping(),
    tax: this.tax(),
    total: this.total(),
  }));

  replace(items: readonly CartItem[], taxRate?: number) {
    this.items.set(items);
    if (taxRate !== undefined) this.taxRate.set(taxRate);
  }

  dispatch(action: CartAction) {
    switch (action.type) {
      case 'increment':
        this.items.update((list) =>
          list.map((item) =>
            item.id === action.id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          ),
        );
        break;
      case 'decrement':
        this.items.update((list) =>
          list
            .map((item) =>
              item.id === action.id
                ? { ...item, quantity: item.quantity - 1 }
                : item,
            )
            .filter((item) => item.quantity > 0),
        );
        break;
      case 'remove':
        this.items.update((list) =>
          list.filter((item) => item.id !== action.id),
        );
        break;
      case 'apply-promo': {
        const normalized = action.code.trim().toUpperCase();
        if (!normalized) {
          this.promoError.set('Enter a promo code (try NEURAL20).');
          return;
        }
        if (PROMO_RATES[normalized]) {
          this.promoCode.set(normalized);
          this.promoError.set('');
        } else {
          this.promoError.set(`"${normalized}" is not valid. Try NEURAL20.`);
        }
        break;
      }
      case 'clear-promo':
        this.promoCode.set(null);
        this.promoError.set('');
        break;
    }
  }
}
