import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import {
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NSelectButton,
} from '@neuralangular/angular-ui';
import {
  ProductCatalogModel,
  type ProductItem,
  type ProductSort,
} from './product-grid.model';
export * from './product-grid.model';

@Component({
  selector: 'n-product-grid',
  imports: [CurrencyPipe, NBadge, NButton, NCard, NEmptyState, NSelectButton],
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
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .sort {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--n-text-2);
      font-size: 13px;
    }
    .sort select {
      min-height: var(--n-touch-target, 34px);
      padding: 4px 10px;
      border: 1px solid var(--n-border-1);
      border-radius: 10px;
      background: var(--n-surface-1, Canvas);
      color: var(--n-text-1);
      font: inherit;
    }
    .sort select:focus-visible {
      outline: 2px solid var(--n-color-primary);
      outline-offset: 2px;
    }
    .product-card {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 14px;
      border-radius: 14px;
      border: 1px solid var(--n-border-1);
      background: var(--n-surface-1, transparent);
      transition: border-color 0.2s ease;
    }
    .product-card:hover {
      border-color: var(--n-color-primary);
    }
    .thumb {
      position: relative;
      height: 128px;
      border-radius: 10px;
      border: 1px solid var(--n-border-1);
      overflow: hidden;
      background: color-mix(in srgb, var(--n-color-primary) 12%, transparent);
    }
    .thumb img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .thumb .photo-tag {
      position: absolute;
      top: 8px;
      inset-inline-start: 8px;
    }
    @media (prefers-reduced-motion: no-preference) {
      .thumb img {
        transition: transform 0.45s cubic-bezier(0.2, 0, 0, 1);
      }
      .product-card:hover .thumb img {
        transform: scale(1.06);
      }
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
  readonly title = input('Products');
  readonly currency = input('USD');
  readonly added = output<ProductItem>();
  readonly catalog = new ProductCatalogModel(this.products);

  readonly sortOptions: readonly { id: ProductSort; label: string }[] = [
    { id: 'featured', label: 'Featured' },
    { id: 'price-asc', label: 'Lowest price' },
    { id: 'price-desc', label: 'Highest price' },
  ];

  setSort(value: string) {
    const option = this.sortOptions.find((item) => item.id === value);
    if (option) this.catalog.setSort(option.id);
  }

  add(product: ProductItem) {
    this.catalog.addToBag(product);
    this.added.emit(product);
  }
}
