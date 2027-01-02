/** What a child takes from its parent. */
const INHERITED = [
  'color',
  'color-scheme',
  'direction',
  'visibility',
  'writing-mode',
  'text-orientation',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'font-stretch',
  'font-kerning',
  'font-variant-caps',
  'font-variant-ligatures',
  'font-variant-numeric',
  'font-feature-settings',
  'font-variation-settings',
  '-webkit-font-smoothing',
  'letter-spacing',
  'word-spacing',
  'line-height',
  'tab-size',
  'hyphens',
  'quotes',
  'text-align',
  'text-indent',
  'text-transform',
  'text-shadow',
  'text-rendering',
  'white-space',
  'word-break',
  'overflow-wrap',
  'line-break',
  '-webkit-text-fill-color',
  '-webkit-text-stroke-width',
  '-webkit-text-stroke-color',
  'list-style-type',
  'list-style-position',
  'list-style-image',
  'border-collapse',
  'border-spacing',
  'caption-side',
  'empty-cells',
  'accent-color',
  'image-rendering',
  'fill',
  'fill-opacity',
  'fill-rule',
  'clip-rule',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'paint-order',
  'shape-rendering',
  'text-anchor',
] as const;

const SIDES = ['top', 'right', 'bottom', 'left'] as const;

const OWN = [
  'display',
  'position',
  ...SIDES,
  'z-index',
  'float',
  'clear',
  'box-sizing',
  ...SIDES.flatMap((side) => [
    `margin-${side}`,
    `padding-${side}`,
    `border-${side}-width`,
    `border-${side}-style`,
    `border-${side}-color`,
  ]),
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'border-image-source',
  'border-image-slice',
  'border-image-width',
  'border-image-outset',
  'border-image-repeat',
  'background-color',
  'background-image',
  'background-position',
  'background-size',
  'background-repeat',
  'background-origin',
  'background-clip',
  'background-blend-mode',
  'box-shadow',
  'outline-width',
  'outline-style',
  'outline-color',
  'outline-offset',
  'opacity',
  'overflow-x',
  'overflow-y',
  'text-overflow',
  'transform',
  'transform-origin',
  'transform-box',
  'translate',
  'rotate',
  'scale',
  'filter',
  'backdrop-filter',
  'mix-blend-mode',
  'isolation',
  'clip-path',
  'mask-image',
  'mask-position',
  'mask-size',
  'mask-repeat',
  'mask-origin',
  'mask-clip',
  'mask-composite',
  'mask-mode',
  'object-fit',
  'object-position',
  'appearance',
  'vertical-align',
  'unicode-bidi',
  'flex-direction',
  'flex-wrap',
  'flex-grow',
  'flex-shrink',
  'flex-basis',
  'order',
  'align-items',
  'align-self',
  'align-content',
  'justify-content',
  'justify-items',
  'justify-self',
  'row-gap',
  'column-gap',
  'grid-template-columns',
  'grid-template-rows',
  'grid-template-areas',
  'grid-auto-flow',
  'grid-auto-columns',
  'grid-auto-rows',
  'grid-column-start',
  'grid-column-end',
  'grid-row-start',
  'grid-row-end',
  'table-layout',
  'column-count',
  'column-width',
  'text-decoration-line',
  'text-decoration-style',
  'text-decoration-color',
  'text-decoration-thickness',
  'text-underline-offset',
  '-webkit-line-clamp',
  '-webkit-box-orient',
  'counter-reset',
  'counter-increment',
  'stop-color',
  'stop-opacity',
  'flood-color',
  'flood-opacity',
  'vector-effect',
  'dominant-baseline',
  'alignment-baseline',
] as const;

/** They are the color of the text unless the page says another one. */
const TEXT_COLORED: ReadonlySet<string> = new Set([
  ...SIDES.map((side) => `border-${side}-color`),
  'outline-color',
  'text-decoration-color',
]);

type Values = ReadonlyMap<string, string>;

/** The styles that an element has without the ones of the page. */
interface Defaults {
  readonly own: Values;
  readonly color: string;
  /** Inherited ones that the browser changes for this kind of element, such as the font of a button. */
  readonly changed: ReadonlySet<string>;
}

/**
 * Writes the look of the elements as CSS that does not need the page. Only
 * what is not the default goes in, and equal looks share a class.
 */
export class StyleWriter {
  private readonly classes = new Map<string, string>();
  private readonly defaults = new Map<string, Defaults>();
  private readonly rules: string[] = [];
  private readonly plain: HTMLElement;
  private readonly initial: Values;

  /** `parent` is where it puts the elements that it takes the defaults from. */
  constructor(parent: HTMLElement) {
    this.plain = parent.ownerDocument.createElement('div');
    this.plain.style.cssText = 'all: initial; position: absolute;';
    // The buttons and the fields of a dark page have other colors by default.
    this.plain.style.colorScheme = getComputedStyle(parent).colorScheme;
    parent.append(this.plain);
    this.initial = read(getComputedStyle(this.plain), INHERITED);
  }

  /** Class with the look of an element, and `more` CSS. Without a `parent`, it is the first one. */
  classOf(
    element: Element,
    style: CSSStyleDeclaration,
    parent: CSSStyleDeclaration | null,
    more = '',
  ): string {
    const look = this.write(element, style, parent) + more;
    let key = look;
    const pseudos: [string, string][] = [];
    if (!(element instanceof SVGElement)) {
      for (const name of ['::before', '::after']) {
        const pseudo = getComputedStyle(element, name);
        const content = pseudo.getPropertyValue('content');
        if (!content || content === 'none' || content === 'normal') continue;
        const css = `content:${content};${this.write(null, pseudo, style)}`;
        pseudos.push([name, css]);
      }
      const part =
        style.display === 'list-item'
          ? '::marker'
          : element.hasAttribute('placeholder')
            ? '::placeholder'
            : null;
      if (part) {
        const { color, opacity } = getComputedStyle(element, part);
        if (color && color !== style.color) {
          pseudos.push([part, `color:${color};opacity:${opacity || 1};`]);
        }
      }
      for (const [name, css] of pseudos) key += name + css;
    }
    let name = this.classes.get(key);
    if (!name) {
      name = `nf-x${this.classes.size + 1}`;
      this.classes.set(key, name);
      this.rules.push(`.${name}{${look}}`);
      for (const [pseudo, css] of pseudos) {
        this.rules.push(`.${name}${pseudo}{${css}}`);
      }
    }
    return name;
  }

  get css(): string {
    return this.rules.join('\n');
  }

  private write(
    element: Element | null,
    style: CSSStyleDeclaration,
    parent: CSSStyleDeclaration | null,
  ): string {
    const defaults = this.defaultsOf(element);
    let css = '';
    for (const name of INHERITED) {
      const value = style.getPropertyValue(name);
      const before = parent?.getPropertyValue(name);
      // The first element says all of them, because the page is not around it.
      if (
        value &&
        (!parent || value !== before || defaults.changed.has(name))
      ) {
        // As a fixed color, it would also be the one of the numbers of a list.
        const isTextColor =
          name.startsWith('-webkit-text-') && value === style.color;
        css += `${name}:${isTextColor ? 'currentcolor' : value};`;
      }
    }
    for (const name of OWN) {
      let value = style.getPropertyValue(name);
      const usual = defaults.own.get(name);
      if (!value || value === usual) continue;
      // A border that the page sets, also with its color, changes the look of a control.
      if (
        TEXT_COLORED.has(name) &&
        value === style.color &&
        usual === defaults.color
      ) {
        continue;
      }
      if (name === 'display' && isClamped(style)) value = '-webkit-box';
      // There is no window to be fixed to, and nobody can scroll.
      if (name === 'position' && value === 'fixed') value = 'absolute';
      if (name === 'position' && value === 'sticky') value = 'relative';
      if (name.startsWith('overflow-') && value !== 'visible') value = 'hidden';
      css += `${name}:${value};`;
    }
    const isShape =
      element instanceof SVGElement && element.localName !== 'svg';
    if (
      !isShape &&
      style.display !== 'inline' &&
      style.display !== 'contents'
    ) {
      for (const name of ['width', 'height']) {
        const value = style.getPropertyValue(name);
        if (value && value !== 'auto') css += `${name}:${value};`;
      }
    }
    return css;
  }

  private defaultsOf(element: Element | null): Defaults {
    const key = element
      ? `${element.namespaceURI} ${element.localName} ${element.getAttribute('type') ?? ''}`
      : '';
    let defaults = this.defaults.get(key);
    if (!defaults) {
      const document = this.plain.ownerDocument;
      // A name with a dash can be a component, and making one runs its code.
      const sample =
        element && !element.localName.includes('-')
          ? document.createElementNS(element.namespaceURI, element.localName)
          : document.createElement('span');
      const type = element?.getAttribute('type');
      if (type) sample.setAttribute('type', type);
      sample.setAttribute('style', 'all: revert');
      (sample as HTMLElement).style?.setProperty('all', 'revert');
      let holder: Element = this.plain;
      if (sample instanceof SVGElement && element!.localName !== 'svg') {
        holder = document.createElementNS(sample.namespaceURI, 'svg');
        this.plain.append(holder);
      }
      holder.append(sample);
      const style = getComputedStyle(sample);
      const inherited = read(style, INHERITED);
      defaults = {
        own: read(style, OWN),
        color: style.color,
        changed: new Set(
          INHERITED.filter(
            (name) => inherited.get(name) !== this.initial.get(name),
          ),
        ),
      };
      (holder === this.plain ? sample : holder).remove();
      this.defaults.set(key, defaults);
    }
    return defaults;
  }
}

/** With `-webkit-line-clamp`, some browsers give a display that does not cut the text. */
function isClamped(style: CSSStyleDeclaration): boolean {
  const lines = style.getPropertyValue('-webkit-line-clamp');
  return lines !== '' && lines !== 'none';
}

function read(style: CSSStyleDeclaration, names: readonly string[]): Values {
  return new Map(names.map((name) => [name, style.getPropertyValue(name)]));
}
