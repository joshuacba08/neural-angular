import { computed, linkedSignal, signal, type Signal } from '@angular/core';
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
  readonly children?: readonly CommandEntry[];
}

export interface HighlightSegment {
  readonly text: string;
  readonly match: boolean;
}

export class CommandPaletteModel {
  private readonly queryState = signal('');
  private readonly scopeState = signal<CommandScope>('all');
  private readonly indexState = signal(0);
  private readonly pageStack = signal<readonly CommandEntry[]>([]);
  private readonly recentIds = signal<readonly string[]>([]);
  private readonly pinnedIds = linkedSignal<ReadonlySet<string>>(
    () => new Set(this.pinned()),
  );
  readonly rawQuery = this.queryState.asReadonly();
  readonly activeIndex = this.indexState.asReadonly();

  readonly currentPage = computed(() => {
    const stack = this.pageStack();
    return stack.length ? stack[stack.length - 1] : null;
  });

  readonly effectiveScope = computed<CommandScope>(() => {
    const q = this.rawQuery().trim();
    if (q.startsWith('>')) return 'actions';
    if (q.startsWith('#')) return 'navigation';
    if (q.startsWith('@')) return 'team';
    return this.scopeState();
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

  /** Whether Escape has something to clear before it closes the palette. */
  readonly pristine = computed(
    () =>
      !this.rawQuery() && !this.currentPage() && this.scopeState() === 'all',
  );

  constructor(
    private readonly commands: Signal<readonly CommandEntry[]>,
    private readonly pinned: Signal<readonly string[]>,
  ) {}

  setQuery(value: string) {
    this.queryState.set(value);
    this.indexState.set(0);
  }

  setScope(scope: CommandScope) {
    this.scopeState.set(scope);
    // A prefix such as ">" in the text would win over the scope.
    this.queryState.update((query) => query.replace(/^\s*[>#@]\s*/, ''));
    this.indexState.set(0);
  }

  activate(index: number) {
    this.indexState.set(index);
  }

  move(delta: number) {
    const total = this.grouped().ordered.length;
    if (!total) return;
    this.indexState.update((i) => (i + delta + total) % total);
  }

  popPage() {
    this.pageStack.update((stack) => stack.slice(0, -1));
    this.queryState.set('');
    this.indexState.set(0);
  }

  reset() {
    this.queryState.set('');
    this.scopeState.set('all');
    this.pageStack.set([]);
    this.indexState.set(0);
  }

  togglePin(id: string): readonly string[] {
    const next = new Set(this.pinnedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.pinnedIds.set(next);
    return [...next];
  }

  isPinned(id: string): boolean {
    return this.pinnedIds().has(id);
  }

  /** Opens the submenu of a command, or returns the command to run. */
  run(entry: CommandEntry): CommandEntry | null {
    if (entry.children?.length) {
      this.pageStack.update((stack) => [...stack, entry]);
      this.queryState.set('');
      this.indexState.set(0);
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
