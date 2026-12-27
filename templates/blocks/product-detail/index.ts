import { Component, input, output } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import {
  NBadge,
  NButton,
  NCard,
  NIcon,
  NSelectButton,
} from '@neuralangular/angular-ui';
import {
  ProductDetailStore,
  type ProductSpec,
  type ProductVariant,
} from './product-detail.store';
export * from './product-detail.store';

@Component({
  selector: 'n-product-detail',
  imports: [
    CurrencyPipe,
    DecimalPipe,
    NBadge,
    NButton,
    NCard,
    NIcon,
    NSelectButton,
  ],
  styleUrl: '../shared/workspace.css',
  styles: `
    .pdp {
      display: grid;
      grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
      gap: 24px;
      align-items: start;
    }
    .stage {
      position: relative;
      height: 250px;
      margin: 0;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      overflow: hidden;
    }
    .stage img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .stage figcaption {
      position: absolute;
      bottom: 12px;
      inset-inline-start: 12px;
    }
    .thumbs {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
      gap: 8px;
      margin-top: 10px;
    }
    .thumb-btn {
      position: relative;
      height: 54px;
      padding: 0;
      border-radius: 10px;
      border: 2px solid var(--n-border-1);
      background: transparent;
      overflow: hidden;
      cursor: pointer;
      transition: border-color 0.15s ease;
    }
    .thumb-btn img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .thumb-btn[aria-pressed='true'] {
      border-color: var(--n-color-primary);
    }
    .thumb-btn:focus-visible,
    .save-btn:focus-visible {
      outline: 2px solid var(--n-color-primary);
      outline-offset: 2px;
    }
    .save-btn {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      padding: 0;
      border: 1px solid var(--n-border-1);
      border-radius: 99px;
      background: transparent;
      color: var(--n-text-2);
      cursor: pointer;
    }
    .save-btn[aria-pressed='true'] {
      border-color: var(--n-color-danger);
      background: color-mix(in srgb, var(--n-color-danger) 14%, transparent);
      color: var(--n-color-danger);
    }
    .info {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .price {
      font-size: 28px;
      font-weight: 700;
      letter-spacing: -0.04em;
    }
    .option-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    @container (max-width: 580px) {
      .pdp {
        grid-template-columns: 1fr;
      }
    }
  `,
  templateUrl: './product-detail.html',
})
export class ProductDetail {
  readonly product = input.required<ProductSpec>();
  readonly currency = input('USD');
  readonly addedToCart = output<{
    variant: ProductVariant;
    quantity: number;
  }>();
  readonly saveChanged = output<boolean>();

  readonly store = new ProductDetailStore(this.product);

  add() {
    const variant = this.store.variant();
    if (!variant?.stock) return;
    this.addedToCart.emit({ variant, quantity: this.store.quantity() });
  }
}
