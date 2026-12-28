import { computed, signal, type Signal } from '@angular/core';

export interface TestimonialItem {
  readonly id: string;
  readonly author: string;
  readonly role: string;
  readonly company: string;
  readonly segment: string;
  readonly quote: string;
  /** Result in a few words, such as "2x faster". */
  readonly impact?: string;
}

export class TestimonialsFilterModel {
  private readonly segmentState = signal('All');
  readonly segment = this.segmentState.asReadonly();

  readonly segments = computed(() => {
    const unique = new Set(this.items().map((i) => i.segment));
    return ['All', ...Array.from(unique)];
  });

  readonly visible = computed(() => {
    const active = this.segment();
    if (active === 'All') return this.items();
    return this.items().filter((i) => i.segment === active);
  });

  constructor(private readonly items: Signal<readonly TestimonialItem[]>) {}

  setSegment(segment: string) {
    this.segmentState.set(segment);
  }
}
