import { computed, signal, type Signal } from '@angular/core';

export interface HeaderTab {
  readonly id: string;
  readonly label: string;
  readonly count?: number;
}

export interface HeaderMeta {
  readonly label: string;
  readonly value: string;
}

export class PageHeaderController {
  private readonly selectedId = signal<string | null>(null);
  readonly activeTab = computed(() => {
    const list = this.tabs();
    const id = this.selectedId();
    return list.find((tab) => tab.id === id) ?? list[0] ?? null;
  });

  constructor(private readonly tabs: Signal<readonly HeaderTab[]>) {}

  selectTab(id: string) {
    if (this.tabs().some((tab) => tab.id === id)) {
      this.selectedId.set(id);
    }
  }
}
