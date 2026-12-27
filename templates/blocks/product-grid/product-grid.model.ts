import { computed, signal, type Signal } from '@angular/core';

export type ProductSort = 'featured' | 'price-asc' | 'price-desc';

export interface ProductItem {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly price: number;
  readonly rating: number;
  readonly inStock: boolean;
  readonly image?: string;
  readonly badge?: string;
}

export class ProductCatalogModel {
  private readonly categoryState = signal('All');
  private readonly sortState = signal<ProductSort>('featured');
  private readonly bagState = signal<Readonly<Record<string, number>>>({});
  readonly category = this.categoryState.asReadonly();
  readonly sort = this.sortState.asReadonly();

  readonly categories = computed(() => {
    const unique = new Set(this.products().map((p) => p.category));
    return ['All', ...Array.from(unique)];
  });

  readonly totalInBag = computed(() =>
    Object.values(this.bagState()).reduce((sum, count) => sum + count, 0),
  );

  readonly visible = computed(() => {
    const cat = this.category();
    const list =
      cat === 'All'
        ? [...this.products()]
        : this.products().filter((p) => p.category === cat);
    switch (this.sort()) {
      case 'price-asc':
        return list.sort((a, b) => a.price - b.price);
      case 'price-desc':
        return list.sort((a, b) => b.price - a.price);
      default:
        return list;
    }
  });

  constructor(private readonly products: Signal<readonly ProductItem[]>) {}

  setCategory(cat: string) {
    this.categoryState.set(cat);
  }

  setSort(sort: ProductSort) {
    this.sortState.set(sort);
  }

  addToBag(product: ProductItem) {
    if (!product.inStock) return;
    this.bagState.update((counts) => ({
      ...counts,
      [product.id]: (counts[product.id] ?? 0) + 1,
    }));
  }

  quantityFor(id: string): number {
    return this.bagState()[id] ?? 0;
  }
}
