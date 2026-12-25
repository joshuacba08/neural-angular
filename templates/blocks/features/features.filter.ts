import { computed, signal, type Signal } from '@angular/core';
import type { NIconName } from '@neuralangular/angular-ui';

export interface FeatureItem {
  readonly id: string;
  readonly category: string;
  readonly icon?: NIconName;
  readonly title: string;
  readonly description: string;
  readonly badge: string;
}

export class FeatureFilterModel {
  readonly activeCategory = signal('All');
  readonly selectedId = signal<string | null>(null);

  readonly categories = computed(() => {
    const unique = new Set(this.features().map((f) => f.category));
    return ['All', ...Array.from(unique)];
  });

  readonly visible = computed(() => {
    const cat = this.activeCategory();
    if (cat === 'All') return this.features();
    return this.features().filter((f) => f.category === cat);
  });

  constructor(private readonly features: Signal<readonly FeatureItem[]>) {}

  setCategory(category: string) {
    this.activeCategory.set(category);
  }

  select(id: string) {
    this.selectedId.set(id);
  }
}
