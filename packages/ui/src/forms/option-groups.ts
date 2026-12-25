export interface OptionGroup<T> {
  /** Heading of the group, empty for options without a group. */
  readonly label: string;
  /** Options with their position in the whole list. */
  readonly options: readonly { readonly option: T; readonly index: number }[];
}

/**
 * Groups options in order of appearance. Options without a group go first, so
 * they never look like part of the group above them. Groups keep their order when
 * `isVisible` hides some of their options.
 */
export function groupOptions<T>(
  options: readonly T[],
  getGroup: (option: T) => string | undefined,
  isVisible: (option: T) => boolean = () => true,
): OptionGroup<T>[] {
  const groups = new Map<string, T[]>([['', []]]);
  for (const option of options) {
    const label = getGroup(option) ?? '';
    const group = groups.get(label);
    if (group) {
      group.push(option);
    } else {
      groups.set(label, [option]);
    }
  }
  let index = 0;
  return [...groups]
    .map(([label, items]) => [label, items.filter(isVisible)] as const)
    .filter(([, items]) => items.length > 0)
    .map(([label, items]) => ({
      label,
      options: items.map((option) => ({ option, index: index++ })),
    }));
}

function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
}

function searchText(text: string): string {
  return foldText(text).trim();
}

/** Whether a text contains a query, ignoring case and accents. */
export function matchesQuery(text: string, query: string): boolean {
  return searchText(text).includes(searchText(query));
}

/** Start and end of the first part of a text that `matchesQuery` finds. */
export function matchRange(
  text: string,
  query: string,
): readonly [start: number, end: number] | null {
  const needle = searchText(query);
  if (!needle) {
    return null;
  }
  // Folding can change the length, so each folded character keeps its origin.
  let folded = '';
  const origins: number[] = [];
  let index = 0;
  for (const char of text) {
    const part = foldText(char);
    origins.push(...Array.from({ length: part.length }, () => index));
    folded += part;
    index += char.length;
  }
  const at = folded.indexOf(needle);
  return at < 0
    ? null
    : [origins[at], origins[at + needle.length] ?? text.length];
}
