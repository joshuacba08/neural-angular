import { Injectable, computed, type Signal } from '@angular/core';

export const NFilterMatchMode = {
  STARTS_WITH: 'startsWith',
  CONTAINS: 'contains',
  NOT_CONTAINS: 'notContains',
  ENDS_WITH: 'endsWith',
  EQUALS: 'equals',
  NOT_EQUALS: 'notEquals',
  IN: 'in',
  LESS_THAN: 'lt',
  LESS_THAN_OR_EQUAL_TO: 'lte',
  GREATER_THAN: 'gt',
  GREATER_THAN_OR_EQUAL_TO: 'gte',
  BETWEEN: 'between',
  DATE_IS: 'dateIs',
  DATE_IS_NOT: 'dateIsNot',
  DATE_BEFORE: 'dateBefore',
  DATE_AFTER: 'dateAfter',
  FUZZY: 'fuzzy',
  REGEX: 'regex',
} as const;

export type NFilterMatchModeName =
  | (typeof NFilterMatchMode)[keyof typeof NFilterMatchMode]
  | (string & {});

export type NFilterPredicate = (
  value: unknown,
  filter: unknown,
  filterLocale?: string,
) => boolean;

export interface NFilterRule {
  field: string;
  value: unknown;
  matchMode: NFilterMatchModeName;
}

export interface NFilterGroup {
  operator: 'and' | 'or';
  rules: Array<NFilterRule | NFilterGroup>;
}

function normalizeText(val: unknown, locale?: string): string {
  const str = String(val ?? '');
  return locale ? str.toLocaleLowerCase(locale) : str.toLowerCase();
}

/** Text without case or accents, so that "malaga" finds "Málaga". */
function searchText(val: unknown, locale?: string): string {
  return normalizeText(val, locale).normalize('NFD').replace(/\p{M}/gu, '');
}

function toTimestamp(val: unknown): number | null {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val.getTime();
  if (typeof val === 'string' || typeof val === 'number') {
    const parsed = new Date(val).getTime();
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

function sameCalendarDay(a: number, b: number): boolean {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getUTCFullYear() === db.getUTCFullYear() &&
    da.getUTCMonth() === db.getUTCMonth() &&
    da.getUTCDate() === db.getUTCDate()
  );
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = prev[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + cost);
      diag = temp;
    }
  }
  return prev[n];
}

function resolveFieldPath(item: unknown, path: string): unknown {
  if (item == null || typeof item !== 'object') return item;
  return path.split('.').reduce<unknown>((acc, seg) => {
    if (acc != null && typeof acc === 'object') {
      return (acc as Record<string, unknown>)[seg];
    }
    return undefined;
  }, item);
}

/** Filters lists by one or more fields, with built-in and custom rules. */
@Injectable({ providedIn: 'root' })
export class NFilterService {
  readonly filters: Record<string, NFilterPredicate> = {
    startsWith: (value, filter, locale) => {
      if (filter === undefined || filter === null || filter === '') return true;
      if (value === undefined || value === null) return false;
      return searchText(value, locale).startsWith(searchText(filter, locale));
    },

    contains: (value, filter, locale) => {
      if (filter === undefined || filter === null || filter === '') return true;
      if (value === undefined || value === null) return false;
      return searchText(value, locale).includes(searchText(filter, locale));
    },

    notContains: (value, filter, locale) => {
      if (filter === undefined || filter === null || filter === '') return true;
      if (value === undefined || value === null) return true;
      return !searchText(value, locale).includes(searchText(filter, locale));
    },

    endsWith: (value, filter, locale) => {
      if (filter === undefined || filter === null || filter === '') return true;
      if (value === undefined || value === null) return false;
      return searchText(value, locale).endsWith(searchText(filter, locale));
    },

    equals: (value, filter, locale) => {
      if (filter === undefined || filter === null || filter === '') return true;
      if (value === undefined || value === null) return false;
      if (value instanceof Date && filter instanceof Date) {
        return value.getTime() === filter.getTime();
      }
      return normalizeText(value, locale) === normalizeText(filter, locale);
    },

    notEquals: (value, filter, locale) => {
      if (filter === undefined || filter === null || filter === '') return true;
      if (value === undefined || value === null) return true;
      return !this.filters['equals'](value, filter, locale);
    },

    in: (value, filter) => {
      if (!Array.isArray(filter) || filter.length === 0) return true;
      return filter.some((f) => f === value);
    },

    lt: (value, filter) => {
      if (filter === undefined || filter === null || filter === '') return true;
      if (value === undefined || value === null) return false;
      return Number(value) < Number(filter);
    },

    lte: (value, filter) => {
      if (filter === undefined || filter === null || filter === '') return true;
      if (value === undefined || value === null) return false;
      return Number(value) <= Number(filter);
    },

    gt: (value, filter) => {
      if (filter === undefined || filter === null || filter === '') return true;
      if (value === undefined || value === null) return false;
      return Number(value) > Number(filter);
    },

    gte: (value, filter) => {
      if (filter === undefined || filter === null || filter === '') return true;
      if (value === undefined || value === null) return false;
      return Number(value) >= Number(filter);
    },

    between: (value, filter) => {
      if (!Array.isArray(filter) || filter.length < 2) return true;
      const [min, max] = filter;
      if ((min === null || min === undefined) && (max === null || max === undefined)) {
        return true;
      }
      if (value === null || value === undefined) return false;
      const num = Number(value);
      const afterMin = min === null || min === undefined ? true : num >= Number(min);
      const beforeMax = max === null || max === undefined ? true : num <= Number(max);
      return afterMin && beforeMax;
    },

    dateIs: (value, filter) => {
      if (filter === undefined || filter === null || filter === '') return true;
      const a = toTimestamp(value);
      const b = toTimestamp(filter);
      return a !== null && b !== null && sameCalendarDay(a, b);
    },

    dateIsNot: (value, filter) => {
      if (filter === undefined || filter === null || filter === '') return true;
      return !this.filters['dateIs'](value, filter);
    },

    dateBefore: (value, filter) => {
      if (filter === undefined || filter === null || filter === '') return true;
      const a = toTimestamp(value);
      const b = toTimestamp(filter);
      return a !== null && b !== null && a < b && !sameCalendarDay(a, b);
    },

    dateAfter: (value, filter) => {
      if (filter === undefined || filter === null || filter === '') return true;
      const a = toTimestamp(value);
      const b = toTimestamp(filter);
      return a !== null && b !== null && a > b && !sameCalendarDay(a, b);
    },

    fuzzy: (value, filter, locale) => {
      if (filter === undefined || filter === null || filter === '') return true;
      if (value === undefined || value === null) return false;
      const hay = searchText(value, locale);
      const needle = searchText(filter, locale).trim();
      if (!needle) return true;
      if (hay.includes(needle)) return true;
      const tokens = hay.split(/[\s/_-]+/);
      const maxDist = needle.length <= 4 ? 1 : 2;
      return tokens.some((tok) => levenshtein(tok, needle) <= maxDist);
    },

    regex: (value, filter) => {
      if (filter === undefined || filter === null || filter === '') return true;
      if (value === undefined || value === null) return false;
      try {
        const pattern = filter instanceof RegExp ? filter : new RegExp(String(filter).slice(0, 128), 'i');
        // A global pattern remembers where its last match ended.
        pattern.lastIndex = 0;
        return pattern.test(String(value));
      } catch {
        return false;
      }
    },
  };

  register(ruleName: string, fn: NFilterPredicate): void {
    this.filters[ruleName] = fn;
  }

  filter<T>(
    value: ReadonlyArray<T>,
    fields: string[],
    filterValue: unknown,
    filterMatchMode: NFilterMatchModeName,
    filterLocale?: string,
  ): T[] {
    const predicate = this.filters[filterMatchMode];
    if (!predicate || !value) return [...(value ?? [])];

    return value.filter((item) =>
      fields.some((field) =>
        predicate(resolveFieldPath(item, field), filterValue, filterLocale),
      ),
    );
  }

  filterGroup<T>(
    items: ReadonlyArray<T>,
    group: NFilterGroup,
    filterLocale?: string,
  ): T[] {
    const evalGroup = (item: T, g: NFilterGroup): boolean => {
      if (g.rules.length === 0) return true;
      const testRule = (entry: NFilterRule | NFilterGroup): boolean => {
        if ('operator' in entry) {
          return evalGroup(item, entry);
        }
        const fn = this.filters[entry.matchMode];
        return fn ? fn(resolveFieldPath(item, entry.field), entry.value, filterLocale) : true;
      };
      return g.operator === 'and'
        ? g.rules.every(testRule)
        : g.rules.some(testRule);
    };

    return items.filter((item) => evalGroup(item, group));
  }
}

/** Creates a signal with the items that match a search text. */
export function createFilteredSignal<T>(
  source: Signal<ReadonlyArray<T>>,
  query: Signal<unknown>,
  options: {
    fields: string[];
    matchMode?: NFilterMatchModeName | Signal<NFilterMatchModeName>;
    locale?: string;
    service?: NFilterService;
  },
): Signal<T[]> {
  const svc = options.service ?? new NFilterService();
  return computed(() => {
    const mode =
      typeof options.matchMode === 'function'
        ? options.matchMode()
        : (options.matchMode ?? NFilterMatchMode.CONTAINS);
    return svc.filter(source(), options.fields, query(), mode, options.locale);
  });
}
