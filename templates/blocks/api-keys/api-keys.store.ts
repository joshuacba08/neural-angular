import { Injectable, signal } from '@angular/core';

export interface ApiKeyRecord {
  readonly id: string;
  readonly name: string;
  readonly prefix: string;
  readonly scope: 'Read only' | 'Deploy & Edge' | 'Full access';
  readonly lastUsed: string;
}

@Injectable()
export class ApiKeysStore {
  readonly keys = signal<readonly ApiKeyRecord[]>([]);
  readonly draftName = signal('');
  readonly draftScope = signal<ApiKeyRecord['scope']>('Deploy & Edge');
  readonly revealedSecret = signal<string | null>(null);

  readonly scopes: readonly ApiKeyRecord['scope'][] = [
    'Read only',
    'Deploy & Edge',
    'Full access',
  ];

  load(items: readonly ApiKeyRecord[]) {
    this.keys.set(items);
  }

  createKey(): ApiKeyRecord | null {
    const name = this.draftName().trim();
    if (!name) return null;
    const suffix = Math.random().toString(36).slice(2, 8);
    const full = `nk_live_${suffix}_${Date.now().toString(36).slice(-6)}`;
    const record: ApiKeyRecord = {
      id: 'k-' + Date.now(),
      name,
      prefix: full.slice(0, 14) + '••••',
      scope: this.draftScope(),
      lastUsed: 'Just created',
    };
    this.keys.update((list) => [record, ...list]);
    this.revealedSecret.set(full);
    this.draftName.set('');
    return record;
  }

  revoke(id: string) {
    this.keys.update((list) => list.filter((k) => k.id !== id));
  }

  dismissSecret() {
    this.revealedSecret.set(null);
  }
}
