import { computed, signal, type Signal } from '@angular/core';
import type { NIconName } from '@neuralangular/angular-ui';

export type CommandScope = 'all' | 'actions' | 'navigation' | 'team';

export interface CommandEntry {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly group: string;
  readonly scope: Exclude<CommandScope, 'all'>;
  readonly icon: NIconName;
  readonly shortcut?: readonly string[];
  readonly keywords?: string;
  readonly badge?: string;
  readonly children?: readonly CommandEntry[];
}

export interface HighlightSegment {
  readonly text: string;
  readonly match: boolean;
}

export class CommandPaletteModel {
  readonly rawQuery = signal('');
  readonly scope = signal<CommandScope>('all');
  readonly activeIndex = signal(0);
  readonly pageStack = signal<readonly CommandEntry[]>([]);
  readonly recentIds = signal<readonly string[]>([]);
  readonly pinnedIds = signal<ReadonlySet<string>>(new Set(['c-deploy']));

  readonly currentPage = computed(() => {
    const stack = this.pageStack();
    return stack.length ? stack[stack.length - 1] : null;
  });

  readonly effectiveScope = computed<CommandScope>(() => {
    const q = this.rawQuery().trim();
    if (q.startsWith('>')) return 'actions';
    if (q.startsWith('#')) return 'navigation';
    if (q.startsWith('@')) return 'team';
    return this.scope();
  });

  readonly cleanQuery = computed(() => {
    const q = this.rawQuery().trim();
    return /^[>#@]/.test(q) ? q.slice(1).trim().toLowerCase() : q.toLowerCase();
  });

  readonly sourceCommands = computed<readonly CommandEntry[]>(() => {
    const page = this.currentPage();
    return page?.children ?? this.commands();
  });

  readonly filtered = computed(() => {
    const q = this.cleanQuery();
    const activeScope = this.currentPage() ? 'all' : this.effectiveScope();
    const list = this.sourceCommands().filter((cmd) => {
      const scopeOk = activeScope === 'all' || cmd.scope === activeScope;
      if (!scopeOk) return false;
      if (!q) return true;
      const hay =
        `${cmd.label} ${cmd.description} ${cmd.group} ${cmd.keywords ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
    return list;
  });

  readonly grouped = computed(() => {
    const q = this.cleanQuery();
    const pinned = this.pinnedIds();
    const recents = this.recentIds();
    const map = new Map<string, { item: CommandEntry; flatIndex: number }[]>();
    const ordered: CommandEntry[] = [];

    if (!q && !this.currentPage() && this.effectiveScope() === 'all') {
      const byId = new Map(this.sourceCommands().map((c) => [c.id, c]));
      const recentEntries = recents
        .map((id) => byId.get(id))
        .filter((c): c is CommandEntry => Boolean(c));
      if (recentEntries.length) {
        map.set(
          'Recent',
          recentEntries.map((item) => {
            const flatIndex = ordered.length;
            ordered.push(item);
            return { item, flatIndex };
          }),
        );
      }
      const pinnedEntries = this.sourceCommands().filter(
        (c) => pinned.has(c.id) && !recents.includes(c.id),
      );
      if (pinnedEntries.length) {
        map.set(
          'Pinned',
          pinnedEntries.map((item) => {
            const flatIndex = ordered.length;
            ordered.push(item);
            return { item, flatIndex };
          }),
        );
      }
    }

    const seen = new Set(ordered.map((c) => c.id));
    for (const item of this.filtered()) {
      if (seen.has(item.id)) continue;
      const flatIndex = ordered.length;
      ordered.push(item);
      const bucket = map.get(item.group);
      if (bucket) bucket.push({ item, flatIndex });
      else map.set(item.group, [{ item, flatIndex }]);
    }

    return {
      ordered,
      sections: Array.from(map.entries()).map(([group, entries]) => ({
        group,
        entries,
      })),
    };
  });

  readonly activeCommand = computed(
    () => this.grouped().ordered[this.activeIndex()] ?? null,
  );

  constructor(private readonly commands: Signal<readonly CommandEntry[]>) {}

  setQuery(value: string) {
    this.rawQuery.set(value);
    this.activeIndex.set(0);
  }

  setScope(scope: CommandScope) {
    this.scope.set(scope);
    this.activeIndex.set(0);
  }

  move(delta: number) {
    const total = this.grouped().ordered.length;
    if (!total) return;
    this.activeIndex.update((i) => (i + delta + total) % total);
  }

  popPage() {
    this.pageStack.update((stack) => stack.slice(0, -1));
    this.rawQuery.set('');
    this.activeIndex.set(0);
  }

  reset() {
    this.rawQuery.set('');
    this.scope.set('all');
    this.pageStack.set([]);
    this.activeIndex.set(0);
  }

  togglePin(id: string) {
    this.pinnedIds.update((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  isPinned(id: string): boolean {
    return this.pinnedIds().has(id);
  }

  activate(entry: CommandEntry): CommandEntry | null {
    if (entry.children?.length) {
      this.pageStack.update((stack) => [...stack, entry]);
      this.rawQuery.set('');
      this.activeIndex.set(0);
      return null;
    }
    this.recentIds.update((ids) => [
      entry.id,
      ...ids.filter((id) => id !== entry.id).slice(0, 2),
    ]);
    return entry;
  }

  highlight(text: string): HighlightSegment[] {
    const q = this.cleanQuery();
    if (!q) return [{ text, match: false }];
    const idx = text.toLowerCase().indexOf(q);
    if (idx === -1) return [{ text, match: false }];
    const parts: HighlightSegment[] = [];
    if (idx > 0) parts.push({ text: text.slice(0, idx), match: false });
    parts.push({ text: text.slice(idx, idx + q.length), match: true });
    if (idx + q.length < text.length) {
      parts.push({ text: text.slice(idx + q.length), match: false });
    }
    return parts;
  }
}
