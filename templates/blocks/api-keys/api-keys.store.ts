import { computed, linkedSignal, signal, type Signal } from '@angular/core';

export type ApiKeyScope = 'Read only' | 'Deploy & Edge' | 'Full access';

export interface ApiKeyRecord {
  readonly id: string;
  readonly name: string;
  readonly prefix: string;
  readonly scope: ApiKeyScope;
  readonly lastUsed: string;
}

export interface CreatedApiKey {
  readonly record: ApiKeyRecord;
  /** The whole key. The page shows it once and does not keep it. */
  readonly secret: string;
}

/** Your backend. The secret of a key must come from the server. */
export interface ApiKeysGateway {
  create(name: string, scope: ApiKeyScope): Promise<CreatedApiKey>;
  revoke(id: string): Promise<void>;
}

export class ApiKeysStore {
  private readonly keysState = linkedSignal(() => this.saved());
  private readonly nameState = signal('');
  private readonly scopeState = signal<ApiKeyScope>('Read only');
  private readonly createdState = signal<CreatedApiKey | null>(null);
  private readonly askingState = signal<ApiKeyRecord | null>(null);
  private readonly busyState = signal<string | null>(null);
  private readonly errorState = signal('');

  readonly keys = this.keysState.asReadonly();
  readonly draftName = this.nameState.asReadonly();
  readonly draftScope = this.scopeState.asReadonly();
  /** The new key, until the person closes it. */
  readonly created = this.createdState.asReadonly();
  /** The key that waits for a confirmation to be revoked. */
  readonly asking = this.askingState.asReadonly();
  /** 'create', or the id of the key that is being revoked. */
  readonly busy = this.busyState.asReadonly();
  readonly error = this.errorState.asReadonly();
  readonly canCreate = computed(
    () => this.draftName().trim() !== '' && this.busy() === null,
  );

  readonly scopes: readonly ApiKeyScope[] = [
    'Read only',
    'Deploy & Edge',
    'Full access',
  ];

  constructor(private readonly saved: Signal<readonly ApiKeyRecord[]>) {}

  rename(name: string) {
    this.nameState.set(name);
  }

  selectScope(scope: ApiKeyScope) {
    this.scopeState.set(scope);
  }

  async create(gateway: ApiKeysGateway) {
    if (!this.canCreate()) return null;
    const created = await this.attempt('create', () =>
      gateway.create(this.draftName().trim(), this.draftScope()),
    );
    if (!created) return null;
    this.keysState.update((list) => [created.record, ...list]);
    this.createdState.set(created);
    this.nameState.set('');
    return created.record;
  }

  closeSecret() {
    this.createdState.set(null);
  }

  askRevoke(key: ApiKeyRecord) {
    this.askingState.set(key);
  }

  cancelRevoke() {
    this.askingState.set(null);
  }

  /** Revokes the key that was confirmed, and returns it. */
  async revoke(gateway: ApiKeysGateway) {
    const key = this.asking();
    this.askingState.set(null);
    if (!key || this.busy() !== null) return null;
    const done = await this.attempt(key.id, async () => {
      await gateway.revoke(key.id);
      return true;
    });
    if (!done) return null;
    this.keysState.update((list) => list.filter((item) => item.id !== key.id));
    if (this.created()?.record.id === key.id) this.closeSecret();
    return key;
  }

  private async attempt<T>(what: string, action: () => Promise<T>) {
    this.busyState.set(what);
    this.errorState.set('');
    try {
      return await action();
    } catch {
      this.errorState.set('Something went wrong. Please try again.');
      return null;
    } finally {
      this.busyState.set(null);
    }
  }
}
