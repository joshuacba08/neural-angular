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
  private readonly imageState = signal(0);
  private readonly variantId = signal<string | null>(null);
  private readonly savedState = signal(false);

  readonly saved = this.savedState.asReadonly();
  readonly imageIndex = computed(() =>
    Math.min(this.imageState(), Math.max(0, this.product().gallery.length - 1)),
  );
  readonly image = computed(() => this.product().gallery[this.imageIndex()]);

  readonly variant = computed(() => {
    const list = this.product().variants;
    return (
      list.find((item) => item.id === this.variantId()) ??
      list.find((item) => item.stock > 0) ??
      list[0] ??
      null
    );
  });
  readonly finishes = computed(() => [
    ...new Set(this.product().variants.map((item) => item.finish)),
  ]);
  /** Only the editions that exist in the current finish. */
  readonly capacities = computed(() =>
    this.product()
      .variants.filter((item) => item.finish === this.variant()?.finish)
      .map((item) => item.capacity),
  );

  private readonly wanted = signal(1);
  /** Never more than the stock, also after choosing another variant. */
  readonly quantity = computed(() =>
    Math.max(1, Math.min(this.wanted(), this.variant()?.stock ?? 1)),
  );
  readonly total = computed(
    () => (this.variant()?.price ?? 0) * this.quantity(),
  );

  constructor(private readonly product: Signal<ProductSpec>) {}

  showImage(index: number) {
    this.imageState.set(index);
  }

  /** Keeps the edition if it exists in the new finish. */
  selectFinish(finish: string) {
    const list = this.product().variants.filter(
      (item) => item.finish === finish,
    );
    const same = list.find((item) => item.capacity === this.variant()?.capacity);
    this.selectVariant(same ?? list[0]);
  }

  selectCapacity(capacity: string) {
    const finish = this.variant()?.finish;
    this.selectVariant(
      this.product().variants.find(
        (item) => item.finish === finish && item.capacity === capacity,
      ),
    );
  }

  adjustQuantity(step: 1 | -1) {
    this.wanted.set(this.quantity() + step);
  }

  toggleSaved() {
    this.savedState.update((saved) => !saved);
    return this.saved();
  }

  private selectVariant(variant: ProductVariant | undefined) {
    if (variant) this.variantId.set(variant.id);
  }
}
