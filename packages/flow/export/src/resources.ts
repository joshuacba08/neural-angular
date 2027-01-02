/** Brings the images and the fonts of a page into the drawing, which cannot load anything. */
export class Resources {
  /** Addresses that did not load. */
  readonly missing = new Set<string>();
  private readonly loaded = new Map<string, Promise<string | null>>();

  constructor(
    private readonly document: Document,
    private readonly signal?: AbortSignal,
  ) {}

  /** The file as a `data:` address, or `null` if the page cannot read it. */
  load(url: string): Promise<string | null> {
    if (url.startsWith('data:')) return Promise.resolve(url);
    let result = this.loaded.get(url);
    if (!result) {
      result = fetch(url, { signal: this.signal })
        .then((response) => {
          if (!response.ok) throw new Error(response.statusText);
          return response.blob();
        })
        .then(toDataUrl)
        .catch(() => {
          this.signal?.throwIfAborted();
          this.missing.add(url);
          return null;
        });
      this.loaded.set(url, result);
    }
    return result;
  }

  /** Puts the files in the `url()` of some CSS. */
  async inline(css: string, base = this.document.baseURI): Promise<string> {
    const urls = new Map<string, string>();
    for (const [match, , address] of css.matchAll(/url\((["']?)(.*?)\1\)/g)) {
      if (address.startsWith('data:') || urls.has(match)) continue;
      const url = new URL(address, base);
      if (
        url.hash &&
        url.href.startsWith(this.document.baseURI.split('#')[0] + '#')
      ) {
        // Something of the same drawing, such as a gradient.
        urls.set(match, `url("${url.hash}")`);
        continue;
      }
      const data = await this.load(url.href);
      urls.set(match, data ? `url("${data}")` : 'none');
    }
    return css.replace(
      /url\((["']?)(.*?)\1\)/g,
      (match) => urls.get(match) ?? match,
    );
  }

  /** The `@font-face` rules for the texts of the drawing. */
  async fonts(uses: FontUses): Promise<string> {
    if (uses.size === 0) return '';
    const faces = await this.findFaces();
    const css: string[] = [];
    for (const [family, { weights, text }] of uses) {
      const own = faces.filter((face) => face.family === family);
      for (const face of own) {
        const isNearest = [...weights].some(
          (weight) =>
            distance(face, weight) ===
            Math.min(
              ...own
                .filter(({ style }) => style === face.style)
                .map((other) => distance(other, weight)),
            ),
        );
        if (!isNearest || !hasSome(face.range, text)) continue;
        const source = /url\((["']?)(.*?)\1\)/.exec(face.src);
        if (!source) continue;
        const data = await this.load(new URL(source[2], face.base).href);
        if (!data) continue;
        css.push(
          `@font-face{font-family:"${family}";font-style:${face.style};font-weight:${face.weight};${face.range ? `unicode-range:${face.range};` : ''}src:url("${data}")}`,
        );
      }
    }
    return css.join('\n');
  }

  private async findFaces(): Promise<FontFaceRule[]> {
    const faces: FontFaceRule[] = [];
    const visit = (rules: CSSRuleList, base: string): void => {
      for (const rule of rules) {
        if (rule instanceof CSSFontFaceRule) {
          const get = (name: string) =>
            rule.style.getPropertyValue(name).trim();
          const [min = 400, max = min] = (get('font-weight') || '400')
            .replace('normal', '400')
            .replace('bold', '700')
            .split(/\s+/)
            .map(Number);
          faces.push({
            family: unquote(get('font-family')),
            style: get('font-style') || 'normal',
            weight: min === max ? `${min}` : `${min} ${max}`,
            min,
            max,
            range: get('unicode-range'),
            src: get('src'),
            base,
          });
        } else if (rule instanceof CSSImportRule) {
          sheets.push(rule.styleSheet);
        } else if ('cssRules' in rule) {
          visit(rule.cssRules as CSSRuleList, base);
        }
      }
    };
    const sheets: (CSSStyleSheet | null)[] = [
      ...this.document.styleSheets,
      ...(this.document.adoptedStyleSheets ?? []),
    ];
    // An imported sheet goes to the end of the list while it is read.
    for (const sheet of sheets) {
      if (!sheet || sheet.disabled) continue;
      const base = sheet.href ?? this.document.baseURI;
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        // The page cannot read a sheet of another site, but it can ask for it.
        try {
          const response = await fetch(base, { signal: this.signal });
          const copy = new CSSStyleSheet();
          copy.replaceSync(await response.text());
          rules = copy.cssRules;
        } catch {
          this.signal?.throwIfAborted();
          continue;
        }
      }
      visit(rules, base);
    }
    return faces;
  }
}

interface FontFaceRule {
  readonly family: string;
  readonly style: string;
  readonly weight: string;
  readonly min: number;
  readonly max: number;
  readonly range: string;
  readonly src: string;
  readonly base: string;
}

/** Fonts of the drawing, with the weights and the letters that it has of each one. */
export type FontUses = Map<string, { weights: Set<number>; text: Set<string> }>;

export function addFontUse(
  uses: FontUses,
  style: CSSStyleDeclaration,
  text: string,
): void {
  for (const item of style.fontFamily.split(',')) {
    const family = unquote(item.trim());
    let use = uses.get(family);
    if (!use) uses.set(family, (use = { weights: new Set(), text: new Set() }));
    use.weights.add(Number(style.fontWeight) || 400);
    for (const letter of text) use.text.add(letter);
  }
}

function distance({ min, max }: FontFaceRule, weight: number): number {
  return Math.max(0, min - weight, weight - max);
}

/** Whether a `unicode-range` has one of the letters. */
function hasSome(range: string, letters: ReadonlySet<string>): boolean {
  if (!range) return true;
  const parts = range.split(',').map((part) => {
    const [from, to = from] = part.trim().replace(/^u\+/i, '').split('-');
    return [
      Number.parseInt(from.replaceAll('?', '0'), 16),
      Number.parseInt(to.replaceAll('?', 'F'), 16),
    ];
  });
  return [...letters].some((letter) => {
    const code = letter.codePointAt(0)!;
    return parts.some(([from, to]) => code >= from && code <= to);
  });
}

function unquote(text: string): string {
  return text.replace(/^(["'])(.*)\1$/, '$2');
}

export function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
