import { NFlowComponent, type NFlowStore } from '@neuralangular/angular-flow';
import {
  exportFlowToSvg,
  type NFlowRect,
} from '@neuralangular/angular-flow/core';

import { Resources, addFontUse, type FontUses } from './resources.js';
import { StyleWriter } from './styles.js';

/** What goes in an image or on paper, and how it looks. */
export interface NFlowDrawingOptions {
  /** Only these nodes, with what is inside the ones that are groups. By default, all of them. */
  nodeIds?: Iterable<string>;
  /** Room around the nodes, in pixels. Default: 24. */
  padding?: number;
  /** A color of CSS, or `'transparent'`. By default, the one of the canvas. */
  background?: string;
  /** `'light'` draws with the light colors, also on a dark page. By default, it has the ones of the page. */
  theme?: 'page' | 'light';
  /** Name of the drawing, for a screen reader. */
  title?: string;
  /** Puts the fonts of the page inside. Without them, the file is smaller. Default: `true`. */
  fonts?: boolean;
  /** Stops it. The promise is rejected with its reason. */
  signal?: AbortSignal;
}

/** A flow copied from the page, as an SVG that does not need the page. */
export interface Drawing {
  /** Part of the graph that it has. */
  readonly area: NFlowRect;
  /** Images and fonts that the page could not read. */
  readonly missing: readonly string[];
  /**
   * With a `scale`, the HTML is larger and the SVG is not stretched, because
   * Safari does not stretch the HTML that is in an SVG.
   */
  readonly svg: (options?: { scale?: number; fallback?: boolean }) => string;
}

/** A flow of the page: its component, or its store. */
export type NFlowExportSource = NFlowComponent | NFlowStore;

export function storeOf(flow: NFlowExportSource): NFlowStore {
  return flow instanceof NFlowComponent ? flow.store : flow;
}

/** Things that are for editing, or that an image cannot have. */
const LEFT_OUT = [
  '[data-nf-noexport]',
  '.nf-edge__hit',
  '.nf-edge__reconnect-handle',
  '.nf-helper-line',
  '.nf-proximity-line',
  '.nf-connection-line',
  '.nf-connection-line__path',
  '.nf-edge-label-input',
  '.nf-node-peer-badge',
  '.nf-resizer',
  '.nf-node-toolbar',
  'n-flow-presence-layer',
  'script, style, link, template, iframe, object, embed, audio',
].join(',');

const MARKS = [
  'nf-node--match',
  'nf-node--match-current',
  'nf-node--dragging',
  'nf-edge--match',
];

/** Attributes of HTML that change how an element looks. */
const ATTRIBUTES = new Set([
  'alt',
  'checked',
  'cols',
  'colspan',
  'dir',
  'disabled',
  'lang',
  'max',
  'min',
  'multiple',
  'open',
  'placeholder',
  'reversed',
  'rows',
  'rowspan',
  'selected',
  'size',
  'span',
  'src',
  'start',
  'type',
  'value',
  'wrap',
]);

/** Time in milliseconds that it works before the browser can do something else. */
const SLICE = 12;

export async function drawFlow(
  flow: NFlowExportSource,
  options: NFlowDrawingOptions = {},
): Promise<Drawing> {
  const { signal, padding = 24 } = options;
  signal?.throwIfAborted();
  const store = storeOf(flow);
  const stage = await store.drawForExport(
    (canvas, nodeIds) => copyCanvas(canvas, nodeIds, options),
    { nodeIds: options.nodeIds },
  );
  const document = stage.ownerDocument;
  const resources = new Resources(document, signal);
  const fontUses: FontUses = new Map();
  const classes = new Map<Element, string>();
  const removed: Element[] = [];
  const view = stage.firstElementChild!;

  let css: string;
  let area: NFlowRect;
  let background: string;
  try {
    signal?.throwIfAborted();
    const writer = new StyleWriter(stage);
    const styles = new Map<Element, CSSStyleDeclaration>();
    const root = getComputedStyle(stage);
    background = options.background ?? root.backgroundColor;
    classes.set(stage, writer.classOf(stage, root, null));
    styles.set(stage, root);
    const walker = document.createTreeWalker(view, NodeFilter.SHOW_ELEMENT);
    let sliceStart = performance.now();
    for (let node: Node | null = view; node; ) {
      const element = node as Element;
      const style = getComputedStyle(element);
      if (style.display === 'none' && !element.closest('defs, marker')) {
        removed.push(element);
        node = nextAfter(walker, element);
        continue;
      }
      styles.set(element, style);
      const isField =
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement;
      const text = isField
        ? element.value || element.placeholder
        : [...element.childNodes]
            .filter((child) => child.nodeType === Node.TEXT_NODE)
            .map((child) => child.nodeValue)
            .join('')
            .trim();
      classes.set(
        element,
        writer.classOf(
          element,
          style,
          styles.get(element.parentElement!)!,
          text && !isField ? keepTextWhole(element, style) : '',
        ),
      );
      if (text)
        addFontUse(fontUses, style, transformText(text, style.textTransform));
      if (performance.now() - sliceStart > SLICE) {
        await pause();
        signal?.throwIfAborted();
        sliceStart = performance.now();
      }
      node = walker.nextNode();
    }
    area = measure(stage, view, padding);
    css = writer.css;
  } finally {
    stage.remove();
  }

  // Out of the page, the copy can lose what only the page needs.
  for (const element of removed) element.remove();
  const used = getUsedIds(view, css);
  for (const [element, name] of classes) {
    if (element !== stage && !view.contains(element)) continue;
    clean(element, used);
    element.setAttribute('class', name);
  }
  const comments = document.createTreeWalker(view, NodeFilter.SHOW_COMMENT);
  const all: Node[] = [];
  while (comments.nextNode()) all.push(comments.currentNode);
  for (const comment of all) (comment as ChildNode).remove();

  await Promise.all(
    [...view.querySelectorAll('img, image')].map(async (image) => {
      const name = image.localName === 'img' ? 'src' : 'href';
      const address =
        image.getAttribute(name) ??
        image.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
      if (!address) return;
      const data = await resources.load(
        new URL(address, document.baseURI).href,
      );
      image.removeAttributeNS('http://www.w3.org/1999/xlink', 'href');
      if (data) image.setAttribute(name, data);
      else image.removeAttribute(name);
    }),
  );
  css = await resources.inline(css);
  const fonts = options.fonts === false ? '' : await resources.fonts(fontUses);
  signal?.throwIfAborted();

  const body = new XMLSerializer().serializeToString(view);
  const rootClass = classes.get(stage)!;
  const { x, y, width, height } = area;
  const sheet = escapeXml(`${fonts}\n${css}`);
  const isOpaque =
    background !== 'transparent' && background !== 'rgba(0, 0, 0, 0)';
  return {
    area,
    missing: [...resources.missing],
    svg: ({ scale = 1, fallback = true } = {}) => {
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      // Safari puts the shadows of something with a transform in another place.
      const view =
        'GestureEvent' in globalThis
          ? `left:${-x}px;top:${-y}px;transform:none;zoom:${scale}`
          : `left:${-x * scale}px;top:${-y * scale}px;transform:${scale === 1 ? 'none' : `scale(${scale})`};transform-origin:0 0`;
      const place = `.nf-x-page{position:relative;inset:auto;margin:0;width:${w}px;height:${h}px;overflow:hidden;background:none}.nf-x-view{position:absolute;inset:auto;${view}}`;
      const html = `<foreignObject x="0" y="0" width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" class="${rootClass} nf-x-page">${body.replace(/class="([^"]*)"/, 'class="$1 nf-x-view"')}</div></foreignObject>`;
      const text = [
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">`,
        options.title ? `<title>${escapeXml(options.title)}</title>` : '',
        `<style>${sheet}\n${place}</style>`,
        isOpaque
          ? `<rect width="${w}" height="${h}" fill="${escapeXml(background)}"/>`
          : '',
        !fallback
          ? html
          : // Programs that do not know HTML, such as Inkscape, draw the simple one.
            `<switch><g requiredFeatures="http://www.w3.org/TR/SVG11/feature#Extensibility">${html}</g>${drawSimple(store, options, area)}</switch>`,
        '</svg>',
      ].join('');
      return removeControlCharacters(text);
    },
  };
}

/**
 * With another scale, a text can be a part of a pixel wider. If it fits on the
 * page, or if it has one line, it is the same in the image.
 */
function keepTextWhole(element: Element, style: CSSStyleDeclaration): string {
  if (element.clientHeight === 0) return '';
  let css = '';
  if (
    style.textOverflow === 'ellipsis' &&
    element.scrollWidth <= element.clientWidth
  ) {
    css += 'text-overflow:clip;';
  }
  const height =
    element.clientHeight -
    Number.parseFloat(style.paddingTop) -
    Number.parseFloat(style.paddingBottom);
  const line =
    Number.parseFloat(style.lineHeight) ||
    Number.parseFloat(style.fontSize) * 1.3;
  if (style.whiteSpace === 'normal' && height < line * 1.6)
    css += 'white-space:nowrap;';
  return css;
}

/** Copies what the canvas shows into an element out of sight, with the styles of the page. */
function copyCanvas(
  canvas: HTMLElement,
  nodeIds: ReadonlySet<string> | null,
  options: NFlowDrawingOptions,
): HTMLElement {
  const source = canvas.querySelector<HTMLElement>(':scope > .nf-viewport')!;
  const document = canvas.ownerDocument;
  const copy = source.cloneNode(true) as HTMLElement;
  copy.style.transform = 'none';
  copyState(source, copy);
  for (const element of copy.querySelectorAll(LEFT_OUT)) element.remove();
  if (nodeIds) {
    for (const node of copy.querySelectorAll<HTMLElement>('.nf-node')) {
      if (!nodeIds.has(node.dataset['nodeId']!)) node.remove();
    }
  }
  for (const name of MARKS) {
    for (const element of copy.querySelectorAll(`.${name}`))
      element.classList.remove(name);
  }

  const stage = document.createElement('div');
  stage.className = 'nf-export';
  stage.inert = true;
  stage.setAttribute('aria-hidden', 'true');
  if (options.theme === 'light') {
    stage.classList.add('n-theme-light');
    stage.dataset['nTheme'] = 'light';
  }
  stage.append(copy);
  copyDefinitions(copy, document);
  canvas.append(stage);
  return stage;
}

/** What people have written or chosen is not in the attributes, which is all that a copy has. */
function copyState(source: HTMLElement, copy: HTMLElement): void {
  const names = 'input, textarea, select, img, canvas, video';
  const copies = copy.querySelectorAll<HTMLElement>(names);
  source.querySelectorAll<HTMLElement>(names).forEach((element, index) => {
    let target = copies[index];
    if (element instanceof HTMLInputElement) {
      // With a name, a radio button of the copy would take the choice of the page.
      target.removeAttribute('name');
      target.toggleAttribute('checked', element.checked);
      if (isMissingInFirefox(element)) {
        target.replaceWith(drawCheck(element));
      } else if (element.type === 'password') {
        target.setAttribute('value', '•'.repeat(element.value.length));
        target.setAttribute('type', 'text');
      } else if (element.type !== 'file') {
        target.setAttribute('value', element.value);
      }
      return;
    }
    if (element instanceof HTMLTextAreaElement) {
      target.textContent = element.value;
      return;
    }
    if (element instanceof HTMLSelectElement) {
      [...(target as HTMLSelectElement).options].forEach((option, i) =>
        option.toggleAttribute('selected', element.options[i].selected),
      );
      return;
    }
    if (element instanceof HTMLImageElement) {
      target.setAttribute('src', element.currentSrc || element.src);
      target.removeAttribute('srcset');
      target.removeAttribute('sizes');
      target.removeAttribute('loading');
      for (const item of target.parentElement?.querySelectorAll(
        ':scope > source',
      ) ?? []) {
        item.remove();
      }
    } else {
      const image = element.ownerDocument.createElement('img');
      image.className = element.className;
      image.style.cssText = element.style.cssText;
      image.alt = '';
      const picture = takePicture(
        element as HTMLCanvasElement | HTMLVideoElement,
      );
      if (picture) image.src = picture;
      target.replaceWith(image);
      target = image;
    }
    // The copy does not have the size of the file until it loads.
    const { width, height, display } = getComputedStyle(element);
    if (display !== 'none') {
      target.style.width = width;
      target.style.height = height;
    }
  });
}

/** Firefox does not draw the boxes and the radio buttons of the system in an SVG. */
function isMissingInFirefox(element: HTMLInputElement): boolean {
  return (
    (element.type === 'checkbox' || element.type === 'radio') &&
    CSS.supports('-moz-appearance', 'none') &&
    getComputedStyle(element).appearance !== 'none'
  );
}

/** A box or a radio button as shapes, with the size of the one on the page. */
function drawCheck(element: HTMLInputElement): Element {
  const document = element.ownerDocument;
  const style = getComputedStyle(element);
  const isRound = element.type === 'radio';
  const isOn = element.checked || element.indeterminate;
  const accent =
    style.accentColor === 'auto' ? 'AccentColor' : style.accentColor;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.style.cssText = `display:${style.display};width:${style.width};height:${style.height};margin:${style.margin};vertical-align:${style.verticalAlign};opacity:${element.disabled ? 0.5 : style.opacity};flex:none`;
  const add = (
    name: string,
    attributes: Record<string, string>,
    css: string,
  ) => {
    const shape = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes))
      shape.setAttribute(key, value);
    shape.style.cssText = css;
    svg.append(shape);
  };
  add(
    'rect',
    { x: '1', y: '1', width: '14', height: '14', rx: isRound ? '7' : '2.5' },
    `fill:${isOn ? accent : 'Field'};stroke:${isOn ? accent : 'GrayText'};stroke-width:1.5px`,
  );
  if (isOn && isRound) {
    add('circle', { cx: '8', cy: '8', r: '3' }, 'fill:AccentColorText');
  } else if (isOn) {
    const path = element.indeterminate ? 'M4.5 8h7' : 'M4.5 8.2l2.4 2.4 4.6-5';
    add(
      'path',
      { d: path },
      'fill:none;stroke:AccentColorText;stroke-width:2px',
    );
  }
  return svg;
}

function takePicture(
  element: HTMLCanvasElement | HTMLVideoElement,
): string | null {
  try {
    if (element instanceof HTMLCanvasElement) return element.toDataURL();
    const canvas = element.ownerDocument.createElement('canvas');
    canvas.width = element.videoWidth;
    canvas.height = element.videoHeight;
    canvas.getContext('2d')?.drawImage(element, 0, 0);
    return canvas.width && canvas.height ? canvas.toDataURL() : null;
  } catch {
    // It has something of another site, and the browser does not let it out.
    return null;
  }
}

/** Brings the symbols and the gradients that are in other parts of the page. */
function copyDefinitions(copy: HTMLElement, document: Document): void {
  const ids = new Set([...copy.querySelectorAll('[id]')].map(({ id }) => id));
  const pending: Element[] = [copy];
  let holder: Element | null = null;
  for (const root of pending) {
    for (const id of getReferences(root)) {
      const element = ids.has(id) ? null : document.getElementById(id);
      if (!(element instanceof SVGElement)) continue;
      ids.add(id);
      if (!holder) {
        const svg = document.createElementNS(
          'http://www.w3.org/2000/svg',
          'svg',
        );
        svg.setAttribute('width', '0');
        svg.setAttribute('height', '0');
        svg.style.position = 'absolute';
        holder = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        svg.append(holder);
        copy.append(svg);
      }
      const item = element.cloneNode(true) as Element;
      holder.append(item);
      pending.push(item);
    }
  }
}

/** Ids that the attributes of a part of the page use. */
function getReferences(root: Element): Set<string> {
  const ids = new Set<string>();
  for (const element of [root, ...root.querySelectorAll('*')]) {
    for (const { localName, value } of element.attributes) {
      if (localName === 'href' && value.startsWith('#'))
        ids.add(value.slice(1));
      for (const [, id] of value.matchAll(/url\(["']?#([^"')]+)["']?\)/g))
        ids.add(id);
    }
  }
  return ids;
}

function getUsedIds(view: Element, css: string): ReadonlySet<string> {
  const ids = getReferences(view);
  for (const [, id] of css.matchAll(/url\(["']?[^"')]*#([^"')]+)["']?\)/g))
    ids.add(id);
  return ids;
}

/** Takes away the attributes that do not change the look, which can also have private data. */
function clean(element: Element, usedIds: ReadonlySet<string>): void {
  const isDrawing = element instanceof SVGElement;
  for (const attribute of [...element.attributes]) {
    const { name } = attribute;
    const keep =
      name === 'id'
        ? usedIds.has(attribute.value)
        : isDrawing
          ? !/^(class|style|role|tabindex|focusable|on.*|aria-.*|data-.*|_ng.*|ng-.*)$/.test(
              name,
            )
          : ATTRIBUTES.has(name);
    // The class has the value of the variables, which are only on the page.
    if (!keep || attribute.value.includes('var(--'))
      element.removeAttributeNode(attribute);
  }
  // The styles say it now, and a control that is off has other colors.
  if (element.localName === 'a') element.removeAttribute('href');
}

/** Area of the graph with everything that is drawn. */
function measure(stage: Element, view: Element, padding: number): NFlowRect {
  const origin = view.getBoundingClientRect();
  // The page can be inside something with another scale.
  const scale =
    stage.getBoundingClientRect().width / (stage as HTMLElement).offsetWidth ||
    1;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const item of view.querySelectorAll(
    '.nf-node, .nf-node > *, .nf-edge__path, .nf-edge-label, .nf-edge-payload-chip',
  )) {
    const rect = item.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    left = Math.min(left, rect.left);
    top = Math.min(top, rect.top);
    right = Math.max(right, rect.right);
    bottom = Math.max(bottom, rect.bottom);
  }
  if (left === Infinity) return { x: 0, y: 0, width: 1, height: 1 };
  const x = Math.floor((left - origin.left) / scale - padding);
  const y = Math.floor((top - origin.top) / scale - padding);
  return {
    x,
    y,
    width: Math.ceil((right - origin.left) / scale + padding) - x,
    height: Math.ceil((bottom - origin.top) / scale + padding) - y,
  };
}

function drawSimple(
  store: NFlowStore,
  options: NFlowDrawingOptions,
  area: NFlowRect,
): string {
  const ids = options.nodeIds && new Set(options.nodeIds);
  const nodes = ids
    ? store
        .nodes()
        .map((node) => (ids.has(node.id) ? node : { ...node, hidden: true }))
    : store.nodes();
  const svg = exportFlowToSvg(nodes, store.edges(), {
    theme: 'light',
    background: 'none',
    defaultEdgeOptions: store.defaultEdgeOptions(),
    shapes: store.shapes(),
    layers: store.layers(),
  });
  const [, x, y] = /viewBox="(\S+) (\S+)/.exec(svg)!;
  return svg.replace(
    '<svg ',
    `<svg x="${Number(x) - area.x}" y="${Number(y) - area.y}" `,
  );
}

/** The next element that is not inside this one. */
function nextAfter(walker: TreeWalker, element: Element): Node | null {
  walker.currentNode = element;
  for (;;) {
    const sibling = walker.nextSibling();
    if (sibling) return sibling;
    if (!walker.parentNode()) return null;
  }
}

function transformText(text: string, transform: string): string {
  return transform === 'none'
    ? text
    : text + text.toUpperCase() + text.toLowerCase();
}

export function escapeXml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** XML cannot have them, and one of them in a text would break the whole file. */
function removeControlCharacters(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,
    '',
  );
}

export function pause(ms = 0): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
