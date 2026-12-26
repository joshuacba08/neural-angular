import { computed, effect, Service, signal } from '@angular/core';

const KEY = 'saved-stays';

// #region solution
@Service()
export class SavedStays {
  private readonly ids = signal<ReadonlySet<string>>(new Set(read()));

  readonly count = computed(() => this.ids().size);

  constructor() {
    // Local storage is outside the signal graph, so this is a fair effect.
    effect(() => localStorage.setItem(KEY, JSON.stringify([...this.ids()])));
  }

  has(id: string): boolean {
    return this.ids().has(id);
  }

  toggle(id: string): void {
    this.ids.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }
}

function read(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved.map(String) : [];
  } catch {
    return [];
  }
}
// #endregion
