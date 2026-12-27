import { computed, signal, type Signal } from '@angular/core';

export interface HeroHighlight {
  readonly id: string;
  readonly label: string;
  readonly headline: string;
  readonly detail: string;
  readonly metric: string;
  readonly image?: string;
}

export interface HeroStat {
  readonly value: string;
  readonly label: string;
}

export class HeroController {
  private readonly activeId = signal<string | null>(null);

  readonly activeHighlight = computed(() => {
    const list = this.highlights();
    const id = this.activeId();
    return list.find((item) => item.id === id) ?? list[0] ?? null;
  });

  constructor(private readonly highlights: Signal<readonly HeroHighlight[]>) {}

  select(id: string) {
    if (this.highlights().some((item) => item.id === id)) {
      this.activeId.set(id);
    }
  }
}
