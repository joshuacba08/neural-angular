import { computed, Injectable, signal } from '@angular/core';
import type { NIconName } from '@neuralangular/angular-ui';

export type McpPermission = 'auto' | 'ask' | 'blocked';

export interface McpToolServer {
  readonly id: string;
  readonly name: string;
  readonly transport: 'stdio' | 'sse';
  readonly icon: NIconName;
  readonly toolsCount: number;
  readonly enabled: boolean;
  readonly permission: McpPermission;
  readonly schemaPreview: string;
}

@Injectable()
export class McpRegistryStore {
  private readonly serversState = signal<readonly McpToolServer[]>([]);
  private readonly selectedId = signal<string | null>(null);
  readonly servers = this.serversState.asReadonly();

  readonly activeCount = computed(
    () => this.servers().filter((s) => s.enabled).length,
  );

  readonly totalTools = computed(() =>
    this.servers()
      .filter((s) => s.enabled)
      .reduce((sum, s) => sum + s.toolsCount, 0),
  );

  readonly selectedServer = computed(() => {
    const list = this.servers();
    const id = this.selectedId();
    return list.find((s) => s.id === id) ?? list[0] ?? null;
  });

  load(items: readonly McpToolServer[]) {
    this.serversState.set(items);
  }

  select(id: string) {
    this.selectedId.set(id);
  }

  toggleEnabled(id: string) {
    this.serversState.update((list) =>
      list.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    );
  }

  setPermission(id: string, permission: McpPermission) {
    this.serversState.update((list) =>
      list.map((s) => (s.id === id ? { ...s, permission } : s)),
    );
  }
}
