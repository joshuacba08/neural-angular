import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { NBadge, NButton, NCard, NEmptyState } from '@neuralangular/angular-ui';
import {
  ProductCatalogModel,
  type ProductItem,
  type ProductSort,
} from './product-grid.model';
export * from './product-grid.model';

@Component({
  selector: 'n-product-grid',
  imports: [CurrencyPipe, NBadge, NButton, NCard, NEmptyState],
  styleUrl: '../shared/workspace.css',
  styles: `
    .controls {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 18px;
    }
    .products {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
      gap: 14px;
    }
    .product-card {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 14px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      background: var(--n-surface-1, transparent);
      transition: transform 0.2s ease, border-color 0.2s ease;
    }
    .product-card:hover {
      transform: translateY(-2px);
      border-color: var(--n-color-primary);
    }
    .thumb {
      position: relative;
      height: 112px;
      border-radius: 10px;
      border: 1px solid var(--n-border-1);
      overflow: hidden;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      padding: 10px;
      background: linear-gradient(
        135deg,
        color-mix(in srgb, var(--n-color-primary) 16%, transparent),
        transparent
      );
    }
    .thumb img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.45s cubic-bezier(0.2, 0, 0, 1);
    }
    .product-card:hover .thumb img {
      transform: scale(1.06);
    }
    .thumb::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(to bottom, rgba(6, 6, 14, 0.55), transparent 65%);
    }
    .thumb > * {
      position: relative;
      z-index: 1;
    }
    .thumb small {
      color: #fff;
      font-weight: 600;
    }
    .price-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-top: auto;
      padding-top: 8px;
    }
  `,
  templateUrl: './product-grid.html',
})
export class ProductGrid {
  readonly products = input.required<readonly ProductItem[]>();
  readonly currency = input('USD');
  readonly added = output<ProductItem>();
  readonly catalog = new ProductCatalogModel(this.products);

  readonly sortOptions: readonly { id: ProductSort; label: string }[] = [
    { id: 'featured', label: 'Featured' },
    { id: 'price-asc', label: 'Price ↑' },
    { id: 'price-desc', label: 'Price ↓' },
  ];

  add(product: ProductItem) {
    this.catalog.addToBag(product);
    this.added.emit(product);
  }
}
