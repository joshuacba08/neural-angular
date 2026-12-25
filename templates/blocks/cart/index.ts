import {
  Component,
  inject,
  input,
  OnChanges,
  output,
  signal,
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import {
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NIcon,
  NInput,
} from '@neuralangular/angular-ui';
import {
  CartStore,
  type CartAction,
  type CartItem,
  type CartSnapshot,
} from './cart.reducer';
export * from './cart.reducer';

@Component({
  selector: 'n-cart-summary',
  imports: [CurrencyPipe, NBadge, NButton, NCard, NEmptyState, NIcon, NInput],
  providers: [CartStore],
  styleUrl: '../shared/workspace.css',
  styles: `
    .item-thumb {
      width: 48px;
      height: 48px;
      border-radius: 10px;
      object-fit: cover;
      border: 1px solid var(--n-border-1);
      flex-shrink: 0;
    }
    .qty {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .qty-value {
      min-width: 22px;
      text-align: center;
      font-weight: 600;
      font-size: 13px;
    }
    .promo-row {
      display: flex;
      gap: 8px;
      align-items: flex-start;
      margin-top: 16px;
    }
    .promo-row n-input {
      flex: 1;
      margin-bottom: 0;
    }
    .promo-error {
      color: var(--n-color-danger, #ef4444);
      font-size: 12px;
      margin-top: 6px;
    }
    .summary {
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px solid var(--n-border-1);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      font-size: 13.5px;
      color: var(--n-text-2);
    }
    .summary-row.is-total {
      padding-top: 10px;
      margin-top: 4px;
      border-top: 1px solid var(--n-border-1);
      font-size: 16px;
      font-weight: 700;
      color: var(--n-text-1);
    }
  `,
  templateUrl: './cart.html',
})
export class CartSummary implements OnChanges {
  readonly items = input.required<readonly CartItem[]>();
  readonly currency = input('USD');
  readonly taxRate = input(0.08);
  readonly changed = output<CartSnapshot>();
  readonly checkout = output<CartSnapshot>();

  readonly store = inject(CartStore);
  readonly codeDraft = signal('');

  ngOnChanges() {
    this.store.replace(this.items(), this.taxRate());
  }

  apply(action: CartAction) {
    this.store.dispatch(action);
    this.changed.emit(this.store.snapshot());
  }

  applyCode() {
    this.apply({ type: 'apply-promo', code: this.codeDraft() });
    if (!this.store.promoError()) {
      this.codeDraft.set('');
    }
  }
}
