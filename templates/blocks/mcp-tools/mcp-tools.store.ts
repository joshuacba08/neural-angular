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
  readonly servers = signal<readonly McpToolServer[]>([]);
  readonly selectedId = signal<string | null>(null);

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
    this.servers.set(items);
  }

  toggleEnabled(id: string) {
    this.servers.update((list) =>
      list.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    );
  }

  setPermission(id: string, permission: McpPermission) {
    this.servers.update((list) =>
      list.map((s) => (s.id === id ? { ...s, permission } : s)),
    );
  }
}
