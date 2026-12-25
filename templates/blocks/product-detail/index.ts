import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { NBadge, NButton, NCard } from '@neuralangular/angular-ui';
import {
  ProductDetailStore,
  type ProductSpec,
  type ProductVariant,
} from './product-detail.store';
export * from './product-detail.store';

@Component({
  selector: 'n-product-detail',
  imports: [CurrencyPipe, NBadge, NButton, NCard],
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
      height: 230px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      overflow: hidden;
      display: flex;
      align-items: flex-end;
      padding: 14px;
    }
    .stage img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.5s cubic-bezier(0.2, 0, 0, 1);
    }
    .stage:hover img {
      transform: scale(1.04);
    }
    .stage::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(6, 6, 14, 0.78), transparent 60%);
    }
    .stage-caption {
      position: relative;
      z-index: 1;
      color: #fff;
    }
    .stage-caption small,
    .stage-caption p {
      color: rgba(255, 255, 255, 0.8);
    }
    .thumbs {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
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
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .thumb-btn img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .thumb-btn.is-active {
      border-color: var(--n-color-primary);
      transform: translateY(-1px);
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
  readonly addedToCart = output<{ variant: ProductVariant; quantity: number }>();

  readonly store = new ProductDetailStore(this.product);

  add() {
    const variant = this.store.activeVariant();
    if (!variant || variant.stock <= 0) return;
    this.addedToCart.emit({ variant, quantity: this.store.quantity() });
  }
}
