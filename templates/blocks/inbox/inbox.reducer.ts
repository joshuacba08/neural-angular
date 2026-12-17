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
  readonly archived = signal(false);
  private readonly state = signal<readonly Notice[]>([]);
  readonly items = this.state.asReadonly();
  readonly visible = computed(() =>
    this.items().filter((item) => item.archived === this.archived()),
  );
  readonly unread = computed(
    () => this.items().filter((item) => !item.read && !item.archived).length,
  );
  replace(items: readonly Notice[]) {
    this.state.set(items);
  }
  dispatch(action: Action) {
    this.state.update((items) => reduceInbox(items, action));
  }
}
