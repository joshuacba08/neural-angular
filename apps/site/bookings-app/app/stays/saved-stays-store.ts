import { computed, effect, Service, signal } from '@angular/core';

const STORAGE_KEY = 'wanderstay-saved-stays';

@Service()
export class SavedStaysStore {
  private readonly ids = signal<ReadonlySet<string>>(new Set(readSaved()));

  readonly count = computed(() => this.ids().size);

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.ids()]));
      } catch {
        // Ignore storage errors in restricted environments.
      }
    });
  }

  has(id: string): boolean {
    return this.ids().has(id);
  }

  toggle(id: string): void {
    this.ids.update((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }
}

function readSaved(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}
