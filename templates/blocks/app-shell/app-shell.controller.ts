import { computed, signal, type Signal } from '@angular/core';
import type { NIconName } from '@neuralangular/angular-ui';

export interface ShellNavItem {
  readonly id: string;
  readonly label: string;
  readonly group: string;
  readonly icon?: NIconName;
  readonly badge?: string;
  readonly summary: string;
}

export class ShellController {
  private readonly collapsedState = signal(false);
  private readonly activeId = signal<string | null>(null);
  readonly collapsed = this.collapsedState.asReadonly();

  readonly activeItem = computed(() => {
    const list = this.items();
    const id = this.activeId();
    return list.find((item) => item.id === id) ?? list[0] ?? null;
  });

  readonly groups = computed(() => {
    const map = new Map<string, ShellNavItem[]>();
    for (const item of this.items()) {
      const bucket = map.get(item.group);
      if (bucket) bucket.push(item);
      else map.set(item.group, [item]);
    }
    return Array.from(map.entries()).map(([name, items]) => ({ name, items }));
  });

  constructor(private readonly items: Signal<readonly ShellNavItem[]>) {}

  select(id: string) {
    if (this.items().some((item) => item.id === id)) {
      this.activeId.set(id);
    }
  }

  toggleSidebar() {
    this.collapsedState.update((value) => !value);
  }
}
