import { computed, signal, type Signal } from '@angular/core';

export interface StorefrontCollection {
  readonly id: string;
  readonly label: string;
  readonly headline: string;
  readonly description: string;
  readonly featuredName: string;
  readonly price: number;
  readonly image?: string;
  readonly finishes: readonly string[];
}

export class StorefrontController {
  private readonly collectionId = signal<string | null>(null);
  private readonly finishChoice = signal<string | null>(null);

  readonly activeCollection = computed(() => {
    const list = this.collections();
    const id = this.collectionId();
    return list.find((item) => item.id === id) ?? list[0] ?? null;
  });

  readonly activeFinish = computed(() => {
    const col = this.activeCollection();
    if (!col) return '';
    const choice = this.finishChoice();
    return choice && col.finishes.includes(choice) ? choice : (col.finishes[0] ?? '');
  });

  constructor(
    private readonly collections: Signal<readonly StorefrontCollection[]>,
  ) {}

  selectCollection(id: string) {
    this.collectionId.set(id);
    this.finishChoice.set(null);
  }

  selectFinish(finish: string) {
    this.finishChoice.set(finish);
  }
}
