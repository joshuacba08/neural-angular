import { PACKAGE_OF, type Domain, type DomainKnowledge } from './knowledge.ts';
import type { Recipe } from './recipes.ts';

export interface SearchResult {
  name: string;
  kind: string;
  domain: string;
  description: string;
  experimental?: boolean;
}

interface Candidate extends SearchResult {
  /** Text that a query can match, from most to least important. */
  fields: string[];
}

const WEIGHTS = [10, 5, 2];
// A search is about what to use. Types and helpers matter once that is known.
const KIND_FACTOR: Record<string, number> = {
  type: 0.4,
  constant: 0.4,
  class: 0.4,
  function: 0.6,
};
/** Common names for things that have another name in Neural Angular. */
const SYNONYMS: Record<string, string[]> = {
  upload: ['dropzone'],
  modal: ['dialog'],
  popup: ['dialog', 'popover'],
  notification: ['toast', 'message'],
  snackbar: ['toast'],
  dropdown: ['select', 'menu'],
  combobox: ['autocomplete', 'select'],
  loading: ['spinner', 'skeleton', 'progress'],
  loader: ['spinner', 'skeleton'],
  grid: ['table'],
  navigation: ['navbar', 'sidebar', 'menu'],
  nav: ['navbar', 'sidebar'],
  topbar: ['navbar', 'toolbar'],
  hamburger: ['navbar'],
  wizard: ['stepper'],
  calendar: ['datepicker', 'scheduler'],
  appointment: ['scheduler'],
  booking: ['scheduler'],
  timetable: ['scheduler'],
  recurring: ['scheduler', 'recurrence'],
  rrule: ['scheduler', 'recurrence'],
  timeline: ['scheduler'],
  ics: ['scheduler', 'icalendar'],
  ical: ['scheduler', 'icalendar'],
  gantt: ['scheduler'],
  collapse: ['accordion', 'panel'],
  toggle: ['switch'],
  graph: ['flow', 'chart'],
  canvas: ['flow'],
  workflow: ['flow'],
  sparkline: ['trend'],
  donut: ['ring'],
  vibration: ['haptic'],
  vibrate: ['haptic'],
  translate: ['messages'],
  translation: ['messages'],
  language: ['messages'],
  i18n: ['messages'],
  localization: ['messages'],
  wysiwyg: ['editor'],
  login: ['sign'],
};
const STOP_WORDS = new Set(
  (
    'an and are as at by for from in is it its of on or that the this to with ' +
    'neural angular component'
  ).split(' '),
);

/** Ranks components, services, types, functions and recipes for a query. */
export function search(
  query: string,
  knowledge: readonly DomainKnowledge[],
  recipes: readonly Recipe[],
  limit: number,
): SearchResult[] {
  const wanted = query.trim().toLowerCase();
  const entries = candidates(knowledge, recipes).map((candidate) => ({
    candidate,
    score: 0,
    matched: 0,
    fields: candidate.fields.map(wordsOf),
  }));
  const words = new Set(wordsOf(query));
  for (const word of words) {
    const alternatives = SYNONYMS[word] ?? [];
    const weights = entries.map(({ fields }) =>
      Math.max(
        weightIn(fields, word),
        ...alternatives.map((other) => weightIn(fields, other) * 0.8),
      ),
    );
    // A word that few entries have says more than a common one.
    const matches = weights.filter((weight) => weight > 0).length;
    const rarity = Math.log(1 + entries.length / (matches || 1));
    entries.forEach((entry, index) => {
      entry.score += weights[index] * rarity;
      if (weights[index] > 0) entry.matched += 1;
    });
  }
  return entries
    .map(({ candidate: { fields: _fields, ...result }, score, matched }) => ({
      result,
      score:
        result.name.toLowerCase() === wanted
          ? Infinity
          : score *
            // Prefer entries that have every word of the query.
            (matched / words.size || 0) *
            (KIND_FACTOR[result.kind] ?? 1),
    }))
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || a.result.name.localeCompare(b.result.name, 'en'),
    )
    .slice(0, limit)
    .map(({ result }) => result);
}

/** The weight of the most important field that has the word, or 0. */
function weightIn(fields: string[][], word: string): number {
  const field = fields.findIndex((parts) =>
    parts.some((part) => sameWord(part, word)),
  );
  return field === -1 ? 0 : WEIGHTS[field];
}

/** Names close to one that does not exist. */
export function suggestNames(
  name: string,
  knowledge: readonly DomainKnowledge[],
): string[] {
  const words = name
    .replace(/^n-/, '')
    .replace(/^N(?=[A-Z])/, '')
    .replace(/(Component|Directive|Service)$/, '');
  return search(words, knowledge, [], 5).map((result) => result.name);
}

function candidates(
  knowledge: readonly DomainKnowledge[],
  recipes: readonly Recipe[],
): Candidate[] {
  return [
    ...recipes.map((recipe) => ({
      name: recipe.id,
      kind: 'recipe',
      domain: recipe.domains.join(', '),
      description: recipe.title,
      fields: [`${recipe.id} ${recipe.title}`, recipe.description],
    })),
    ...knowledge.flatMap(({ domain, manifest }) => [
      ...manifest.declarations
        .filter((declaration) => !declaration.internal)
        .map((declaration) => ({
          ...summary(declaration, declaration.kind, domain),
          fields: [
            `${declaration.name} ${declaration.selector}`,
            declaration.description ?? '',
            [
              ...declaration.inputs,
              ...declaration.outputs,
              ...(declaration.methods ?? []),
            ]
              .map((member) => `${member.name} ${member.description ?? ''}`)
              .join(' '),
          ],
        })),
      ...manifest.services.map((service) => ({
        ...summary(service, 'service', domain),
        fields: [
          service.name,
          service.description ?? '',
          [...(service.properties ?? []), ...(service.methods ?? [])]
            .map((member) => `${member.name} ${member.description ?? ''}`)
            .join(' '),
        ],
      })),
      ...manifest.types.map((type) => ({
        ...summary(type, 'type', domain),
        fields: [type.name, type.description ?? ''],
      })),
      ...manifest.symbols.map((symbol) => ({
        ...summary(symbol, symbol.kind, domain),
        fields: [symbol.name, symbol.description ?? ''],
      })),
    ]),
  ];
}

function summary(
  entry: { name: string; description?: string; experimental?: boolean },
  kind: string,
  domain: Domain,
): SearchResult {
  return {
    name: entry.name,
    kind,
    domain,
    description: entry.description ?? `Exported by ${PACKAGE_OF[domain]}.`,
    experimental: entry.experimental,
  };
}

/** Splits text and identifiers: `NFileCard` gives `file` and `card`. */
function wordsOf(text: string): string[] {
  return text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word));
}

const ENDINGS = /^(s|es|d|ed|r|er|rs|ers|ing|able)$/;

/** Also matches other forms of a word: `upload` and `uploading`, not `form` and `format`. */
function sameWord(part: string, word: string): boolean {
  if (part === word) return true;
  const [short, long] = part.length < word.length ? [part, word] : [word, part];
  return (
    short.length >= 3 &&
    long.startsWith(short) &&
    ENDINGS.test(long.slice(short.length))
  );
}
