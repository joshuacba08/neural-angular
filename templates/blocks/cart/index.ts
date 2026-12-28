import { Component, input, output, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import {
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NIcon,
  NInput,
} from '@neuralangular/angular-ui';
import { injectStepFocus } from '../shared/focus';
import {
  CartStore,
  type CartAction,
  type CartItem,
  type CartPromo,
  type CartRates,
  type CartSnapshot,
} from './cart.reducer';
export * from './cart.reducer';

@Component({
  selector: 'n-cart-summary',
  imports: [CurrencyPipe, NBadge, NButton, NCard, NEmptyState, NIcon, NInput],
  styleUrl: '../shared/workspace.css',
  styles: `
    h1:focus {
      outline: none;
    }
    .item-thumb {
      width: 48px;
      height: 48px;
      border-radius: 10px;
      object-fit: cover;
      border: 1px solid var(--n-border-1);
      flex-shrink: 0;
    }
    .line-total {
      min-width: 72px;
      text-align: end;
    }
    .promo {
      margin: 16px 0;
    }
    .sum {
      padding-top: 14px;
      border-top: 1px solid var(--n-border-1);
    }
    footer n-button {
      flex: 1;
    }
  `,
  templateUrl: './cart.html',
})
export class CartSummary {
  readonly items = input.required<readonly CartItem[]>();
  readonly currency = input('USD');
  readonly rates = input<CartRates>({
    tax: 0,
    shipping: 0,
    freeShippingFrom: 0,
  });
  /** Asks your backend for the discount. Return null if the code is wrong. */
  readonly findPromo =
    input.required<(code: string) => Promise<CartPromo | null>>();
  readonly changed = output<CartSnapshot>();
  readonly checkout = output<CartSnapshot>();

  readonly store = new CartStore(this.items, this.rates);
  private readonly gone = signal(0);
  private readonly focus = injectStepFocus(this.gone);

  apply(action: CartAction) {
    this.store.dispatch(action);
    // The button that had the focus goes away with its row.
    if (action.type === 'remove') this.gone.update((count) => count + 1);
    this.changed.emit(this.store.snapshot());
  }

  async applyCode() {
    if (await this.store.applyPromo(this.findPromo())) {
      this.gone.update((count) => count + 1);
      this.changed.emit(this.store.snapshot());
    } else this.focus.firstError();
  }

  clearCode() {
    this.store.clearPromo();
    this.gone.update((count) => count + 1);
    this.changed.emit(this.store.snapshot());
  }
}
