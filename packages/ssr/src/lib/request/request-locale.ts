interface Preference {
  tag: string;
  quality: number;
  order: number;
}

function sharedSubtags(locale: string, range: string): number {
  const available = locale.split('-');
  const requested = range.split('-');
  let count = 0;
  while (count < available.length && available[count] === requested[count])
    count++;
  return count;
}

function readPreferences(header: string | null): Preference[] {
  const preferences: Preference[] = [];
  for (const entry of header?.split(',') ?? []) {
    const match =
      /^\s*([a-z0-9*-]+)\s*(?:;\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?))?\s*$/i.exec(
        entry,
      );
    if (!match) continue;
    let tag = match[1];
    if (tag !== '*') {
      try {
        [tag] = Intl.getCanonicalLocales(tag);
      } catch {
        continue;
      }
    }
    preferences.push({
      tag,
      quality: Number(match[2] ?? 1),
      order: preferences.length,
    });
  }
  return preferences;
}

export function resolveRequestLocale(
  header: string | null,
  supported?: readonly string[],
  explicit?: string,
): string | undefined {
  if (explicit !== undefined) {
    if (!supported) return explicit;
    const [locale] = Intl.getCanonicalLocales(explicit);
    if (!supported.includes(locale))
      throw new Error(
        `Locale "${explicit}" is not configured for this Neural SSR domain.`,
      );
    return locale;
  }
  const preferences = readPreferences(header).sort(
    (a, b) => b.quality - a.quality,
  );
  if (!supported)
    return preferences.find((p) => p.quality > 0 && p.tag !== '*')?.tag;
  if (!preferences.length) return supported[0];

  const wildcard = preferences.find((p) => p.tag === '*');
  // A specific range (even q=0) governs its translations before a general range.
  const bySpecificity = [...preferences].sort(
    (a, b) => b.tag.length - a.tag.length,
  );
  const choices = supported.map((locale) => {
    const direct = bySpecificity.find(
      (p) => locale === p.tag || locale.startsWith(p.tag + '-'),
    );
    const language = locale.split('-')[0];
    const regional =
      direct ??
      preferences.find(
        (p) => p.quality > 0 && p.tag.split('-')[0] === language,
      );
    const preference = regional ?? wildcard;
    return {
      locale,
      quality: preference?.quality ?? -1, // An unmatched translation is a last resort.
      order: preference?.order ?? preferences.length,
      exact: preference?.tag === locale,
      shared: preference ? sharedSubtags(locale, preference.tag) : 0,
    };
  });
  return choices
    .filter((choice) => choice.quality !== 0)
    .sort(
      (a, b) =>
        b.quality - a.quality ||
        a.order - b.order ||
        Number(b.exact) - Number(a.exact) ||
        b.shared - a.shared,
    )[0]?.locale;
}
