import { computed, Injectable, signal } from '@angular/core';

export interface KnowledgeSource {
  readonly id: string;
  readonly name: string;
  readonly type: 'PDF' | 'Markdown' | 'OpenAPI' | 'CSS';
  readonly chunks: number;
  readonly enabled: boolean;
  readonly status: 'Indexed' | 'Syncing';
  readonly snippet: string;
}

@Injectable()
export class RagIndexStore {
  readonly sources = signal<readonly KnowledgeSource[]>([]);
  readonly query = signal('How do design tokens handle dark mode?');

  readonly activeCount = computed(
    () => this.sources().filter((s) => s.enabled).length,
  );

  readonly totalChunks = computed(() =>
    this.sources()
      .filter((s) => s.enabled)
      .reduce((sum, s) => sum + s.chunks, 0),
  );

  readonly matches = computed(() => {
    const q = this.query().trim().toLowerCase();
    const tokens = q.split(/\s+/).filter((t) => t.length > 2);
    return this.sources()
      .filter((s) => s.enabled)
      .map((source) => {
        const hay = `${source.name} ${source.snippet}`.toLowerCase();
        const hits = tokens.reduce(
          (count, tok) => count + (hay.includes(tok) ? 1 : 0),
          0,
        );
        const score = Math.min(0.98, 0.72 + hits * 0.08);
        return { source, score };
      })
      .sort((a, b) => b.score - a.score);
  });

  load(items: readonly KnowledgeSource[]) {
    this.sources.set(items);
  }

  toggleSource(id: string) {
    this.sources.update((list) =>
      list.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    );
  }

  reindex(id: string) {
    this.sources.update((list) =>
      list.map((s) => (s.id === id ? { ...s, status: 'Syncing' } : s)),
    );
    setTimeout(() => {
      this.sources.update((list) =>
        list.map((s) =>
          s.id === id ? { ...s, status: 'Indexed', chunks: s.chunks + 4 } : s,
        ),
      );
    }, 500);
  }
}
