import { computed, signal, type Signal } from '@angular/core';

export interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
}

export class MemberSelection {
  readonly query = signal('');
  private readonly ids = signal(new Set<string>());
  readonly visible = computed(() => {
    const term = this.query().trim().toLowerCase();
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
    return this.ids().has(id);
  }
  toggle(id: string) {
    const next = new Set(this.ids());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.ids.set(next);
  }
  clear() {
    this.ids.set(new Set());
  }
}
