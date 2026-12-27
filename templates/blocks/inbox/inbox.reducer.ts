import { computed, signal } from '@angular/core';

export interface Notice {
  id: string;
  author: string;
  text: string;
  read: boolean;
  archived: boolean;
}

type Action =
  | { type: 'read-all' }
  | { type: 'toggle-read' | 'archive' | 'restore'; id: string };

export function reduceInbox(
  items: readonly Notice[],
  action: Action,
): Notice[] {
  return items.map((item) => {
    if (action.type === 'read-all')
      return item.archived ? item : { ...item, read: true };
    if (item.id !== action.id) return item;
    if (action.type === 'toggle-read') return { ...item, read: !item.read };
    return { ...item, archived: action.type === 'archive' };
  });
}

export class InboxStore {
  private readonly archivedState = signal(false);
  private readonly itemsState = signal<readonly Notice[]>([]);
  readonly archived = this.archivedState.asReadonly();
  readonly folder = computed(() => (this.archived() ? 'archive' : 'inbox'));
  readonly items = this.itemsState.asReadonly();
  readonly visible = computed(() =>
    this.items().filter((item) => item.archived === this.archived()),
  );
  readonly unread = computed(
    () => this.items().filter((item) => !item.read && !item.archived).length,
  );
  showArchived(archived: boolean) {
    this.archivedState.set(archived);
  }
  replace(items: readonly Notice[]) {
    this.itemsState.set(items);
  }
  dispatch(action: Action) {
    this.itemsState.update((items) => reduceInbox(items, action));
  }
}
