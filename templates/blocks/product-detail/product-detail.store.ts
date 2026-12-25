import { computed, signal, type Signal } from '@angular/core';

export interface ProductVariant {
  readonly id: string;
  readonly finish: string;
  readonly capacity: string;
  readonly price: number;
  readonly stock: number;
}

export interface ProductGalleryImage {
  readonly label: string;
  readonly src: string;
}

export interface ProductSpec {
  readonly name: string;
  readonly tagline: string;
  readonly rating: number;
  readonly reviews: number;
  readonly gallery: readonly ProductGalleryImage[];
  readonly variants: readonly ProductVariant[];
}

export class ProductDetailStore {
  readonly activeImageIndex = signal(0);
  readonly selectedFinish = signal<string | null>(null);
  readonly selectedCapacity = signal<string | null>(null);
  readonly quantity = signal(1);
  readonly saved = signal(false);

  readonly finishes = computed(() =>
    Array.from(new Set(this.product().variants.map((v) => v.finish))),
  );

  readonly capacities = computed(() =>
    Array.from(new Set(this.product().variants.map((v) => v.capacity))),
  );

  readonly activeVariant = computed(() => {
    const list = this.product().variants;
    const finish = this.selectedFinish() ?? this.finishes()[0];
    const capacity = this.selectedCapacity() ?? this.capacities()[0];
    return (
      list.find((v) => v.finish === finish && v.capacity === capacity) ??
      list[0] ??
      null
    );
  });

  readonly lineTotal = computed(
    () => (this.activeVariant()?.price ?? 0) * this.quantity(),
  );

  constructor(private readonly product: Signal<ProductSpec>) {}

  selectFinish(finish: string) {
    this.selectedFinish.set(finish);
  }

  selectCapacity(capacity: string) {
    this.selectedCapacity.set(capacity);
  }

  adjustQty(delta: number) {
    const max = Math.max(1, this.activeVariant()?.stock ?? 1);
    this.quantity.update((q) => Math.max(1, Math.min(max, q + delta)));
  }

  toggleWishlist() {
    this.saved.update((v) => !v);
  }
}
