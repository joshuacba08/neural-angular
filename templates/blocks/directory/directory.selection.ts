import { computed, signal, type Signal } from '@angular/core';

export interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
}

export class MemberSelection {
  private readonly queryState = signal('');
  private readonly idsState = signal<ReadonlySet<string>>(new Set());
  readonly query = this.queryState.asReadonly();
  readonly visible = computed(() => {
    const term = this.queryState().trim().toLowerCase();
    return this.members().filter((member) =>
      [member.name, member.email, member.role].some((value) =>
        value.toLowerCase().includes(term),
      ),
    );
  });
  readonly selected = computed(() =>
    this.members().filter((member) => this.has(member.id)),
  );

  constructor(private readonly members: Signal<readonly Member[]>) {}
  has(id: string) {
    return this.idsState().has(id);
  }
  search(query: string) {
    this.queryState.set(query);
  }
  toggle(id: string) {
    const next = new Set(this.idsState());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.idsState.set(next);
  }
  clear() {
    this.idsState.set(new Set());
  }
}
