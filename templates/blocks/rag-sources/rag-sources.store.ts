import { computed, Injectable, signal } from '@angular/core';

export interface KnowledgeSource {
  readonly id: string;
  readonly name: string;
  readonly type: 'PDF' | 'Markdown' | 'OpenAPI' | 'CSS';
  readonly chunks: number;
  readonly enabled: boolean;
  readonly status: 'Indexed' | 'Syncing' | 'Failed';
  readonly snippet: string;
}

@Injectable()
export class RagIndexStore {
  private readonly sourcesState = signal<readonly KnowledgeSource[]>([]);
  private readonly queryState = signal('');
  readonly sources = this.sourcesState.asReadonly();
  readonly query = this.queryState.asReadonly();

  readonly activeCount = computed(
    () => this.sources().filter((s) => s.enabled).length,
  );

  readonly totalChunks = computed(() =>
    this.sources()
      .filter((s) => s.enabled)
      .reduce((sum, s) => sum + s.chunks, 0),
  );

  /**
   * Sources that share words with the query, best first. It is only a preview:
   * your backend compares the meaning of the chunks.
   */
  readonly matches = computed(() => {
    const words = new Set(
      this.query()
        .toLowerCase()
        .match(/[\p{L}\p{N}-]{4,}/gu),
    );
    if (!words.size) return [];
    return this.sources()
      .filter((source) => source.enabled)
      .map((source) => {
        const text = `${source.name} ${source.snippet}`.toLowerCase();
        const found = [...words].filter((word) => text.includes(word));
        return { source, score: found.length / words.size };
      })
      .filter((match) => match.score > 0)
      .sort((a, b) => b.score - a.score);
  });

  load(items: readonly KnowledgeSource[]) {
    this.sourcesState.set(items);
  }

  search(query: string) {
    this.queryState.set(query);
  }

  toggleSource(id: string) {
    const enabled = !this.sources().find((source) => source.id === id)?.enabled;
    this.patch(id, { enabled });
    return enabled;
  }

  /** Runs `sync`, and keeps the number of chunks that it returns. */
  async reindex(
    source: KnowledgeSource,
    sync: (source: KnowledgeSource) => Promise<number>,
  ) {
    if (source.status === 'Syncing') return false;
    this.patch(source.id, { status: 'Syncing' });
    try {
      const chunks = await sync(source);
      this.patch(source.id, { status: 'Indexed', chunks });
      return true;
    } catch {
      this.patch(source.id, { status: 'Failed' });
      return false;
    }
  }

  private patch(id: string, change: Partial<KnowledgeSource>) {
    this.sourcesState.update((list) =>
      list.map((source) =>
        source.id === id ? { ...source, ...change } : source,
      ),
    );
  }
}
