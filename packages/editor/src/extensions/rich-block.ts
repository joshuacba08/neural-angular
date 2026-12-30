import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import type { EditorView, NodeView } from '@tiptap/pm/view';

import type { NEditorMessages } from '../i18n/editor-messages.js';

/** Whether an event belongs to a control of a block, and not to the document. */
export function isControlEvent(event: Event): boolean {
  const target = event.target as Element | null;
  return Boolean(target?.closest?.('button, input, select, textarea'));
}

/** Whether the page or the editor uses a light theme around `element`. */
export function usesLightTheme(element: Element): boolean {
  const theme = element.closest('.n-ed-root')?.getAttribute('data-editor-theme');
  if (theme === 'paper' || theme === 'sepia' || theme === 'light') return true;
  if (theme === 'neural' || theme === 'nord' || theme === 'obsidian') return false;
  const page = element.ownerDocument.documentElement;
  return (
    page.getAttribute('data-site-theme') === 'light' ||
    page.getAttribute('data-n-theme') === 'light' ||
    page.classList.contains('n-theme-light')
  );
}

/** Calls `callback` when the theme of the page or of the editor changes. */
export function observeTheme(view: EditorView, callback: () => void): () => void {
  if (typeof MutationObserver === 'undefined') return () => undefined;
  const observer = new MutationObserver(callback);
  observer.observe(view.dom.ownerDocument.documentElement, {
    attributes: true,
    attributeFilter: ['data-site-theme', 'data-n-theme', 'data-n-theme-preset', 'class'],
  });
  const root = view.dom.closest('.n-ed-root');
  if (root) {
    observer.observe(root, { attributes: true, attributeFilter: ['data-editor-theme'] });
  }
  return () => observer.disconnect();
}

/** Calls `callback` now, and when the document becomes read-only or editable. */
export function observeEditable(view: EditorView, callback: () => void): () => void {
  callback();
  if (typeof MutationObserver === 'undefined') return () => undefined;
  const observer = new MutationObserver(callback);
  observer.observe(view.dom, { attributes: true, attributeFilter: ['contenteditable'] });
  return () => observer.disconnect();
}

/**
 * Lets the keyboard scroll `preview` while its content is wider than it.
 * With `readOnly`, only while the document cannot be edited.
 * Returns a function that stops it.
 */
export function observeScroll(
  view: EditorView,
  preview: HTMLElement,
  label: string,
  readOnly = false,
): () => void {
  const { ResizeObserver, MutationObserver } = globalThis;
  if (!ResizeObserver || !MutationObserver) return () => undefined;
  const fonts = preview.ownerDocument.fonts as FontFaceSet | undefined;
  let scrolls = false;

  const update = () => {
    const allowed = !readOnly || !view.editable;
    const next =
      allowed &&
      preview.scrollWidth > preview.clientWidth + 1 &&
      /auto|scroll/.test(getComputedStyle(preview).overflowX);
    // Without its tabindex, the preview would lose the focus.
    if (next === scrolls || (allowed && !next && preview.matches(':focus'))) return;
    scrolls = next;
    if (scrolls) {
      preview.tabIndex = 0;
      preview.setAttribute('role', 'group');
      preview.setAttribute('aria-label', label);
    } else {
      for (const name of ['tabindex', 'role', 'aria-label']) preview.removeAttribute(name);
    }
  };

  preview.addEventListener('blur', update);
  preview.addEventListener('focus', () => {
    // A click selects the block, so the document keeps the focus.
    if (view.editable && !preview.matches(':focus-visible')) view.focus();
  });

  const sizes = new ResizeObserver(update);
  sizes.observe(preview);
  const content = new MutationObserver(update);
  content.observe(preview, { childList: true, characterData: true, subtree: true });
  if (readOnly) {
    content.observe(view.dom, { attributes: true, attributeFilter: ['contenteditable'] });
  }
  fonts?.addEventListener?.('loadingdone', update);
  return () => {
    sizes.disconnect();
    content.disconnect();
    fonts?.removeEventListener?.('loadingdone', update);
  };
}

export interface RichBlockOptions {
  node: ProseMirrorNode;
  view: EditorView;
  getPos: () => number | undefined;
  messages: NEditorMessages;
  /** Attribute of the node that has the source. */
  attribute: string;
  /** Attribute of the element that identifies the block. */
  marker: string;
  className: string;
  tag: string;
  tagClass?: string;
  /** Name of the source field for screen readers. */
  sourceLabel: string;
  rows: number;
  previewClass: string;
  /** Whether a click on the preview opens the source. */
  editOnClick?: boolean;
  /** Checks the source before saving it. Returns an error to show. */
  validate?: (source: string) => string | null;
  /** Text of the source field when it opens. */
  format?: (source: string) => string;
  /** Draws the block. */
  render: (source: string, block: RichBlock) => void;
}

/** Block with a preview and a field to edit its source. */
export interface RichBlock {
  dom: HTMLElement;
  bar: HTMLElement;
  preview: HTMLElement;
  /** Shows an error under the preview, or removes it. */
  setError: (message: string | null) => void;
  /** Saves a new source in the document. */
  commit: (source: string) => void;
  source: () => string;
  nodeView: (extra?: { destroy?: () => void }) => NodeView;
}

export function createRichBlock(options: RichBlockOptions): RichBlock {
  const { view, messages, attribute } = options;
  const doc = view.dom.ownerDocument;
  let node = options.node;
  let source = String(node.attrs[attribute] ?? '');
  let editing = false;

  const create = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string) => {
    const element = doc.createElement(tag);
    element.className = className;
    return element;
  };

  const dom = create('div', options.className);
  dom.setAttribute(options.marker, '');
  dom.contentEditable = 'false';

  const bar = create('div', 'n-ed-rich-bar');
  const tag = create('span', `n-ed-rich-tag ${options.tagClass ?? ''}`.trim());
  tag.textContent = options.tag;
  const button = create('button', 'n-ed-rich-btn n-ed-edit-only');
  button.type = 'button';
  bar.append(tag, button);

  const preview = create('div', options.previewClass);
  const error = create('p', 'n-ed-block-error');
  error.setAttribute('role', 'status');
  error.hidden = true;

  const editor = create('div', 'n-ed-rich-edit');
  editor.hidden = true;
  const field = create('textarea', 'n-ed-rich-textarea');
  field.rows = options.rows;
  field.spellcheck = false;
  field.setAttribute('aria-label', options.sourceLabel);
  editor.append(field);
  dom.append(bar, preview, error, editor);

  const setError = (message: string | null) => {
    error.hidden = !message;
    error.textContent = message ?? '';
    field.setAttribute('aria-invalid', String(Boolean(message)));
  };

  const setEditing = (next: boolean) => {
    editing = next && view.editable;
    editor.hidden = !editing;
    button.textContent = editing ? messages.done : messages.edit;
    button.setAttribute('aria-label', `${button.textContent}: ${options.sourceLabel}`);
    button.setAttribute('aria-expanded', String(editing));
    if (editing) {
      field.value = options.format?.(source) ?? source;
      field.focus();
    }
  };

  const block: RichBlock = {
    dom,
    bar,
    preview,
    setError,
    source: () => source,
    commit: (next) => {
      if (!view.editable) return;
      const pos = options.getPos();
      if (typeof pos !== 'number') return;
      source = next;
      view.dispatch(
        view.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, [attribute]: next }),
      );
      options.render(source, block);
    },
    nodeView: (extra) => ({
      dom,
      // With the focus in the preview, the keys scroll it and do not edit the document.
      stopEvent: (event) =>
        isControlEvent(event) || (event.target === preview && event.type.startsWith('key')),
      ignoreMutation: () => true,
      destroy: () => {
        stopScroll();
        extra?.destroy?.();
      },
      update: (updated) => {
        if (updated.type !== node.type) return false;
        node = updated;
        const next = String(updated.attrs[attribute] ?? '');
        if (next !== source) {
          source = next;
          if (editing && doc.activeElement !== field) field.value = options.format?.(next) ?? next;
          options.render(source, block);
        }
        return true;
      },
    }),
  };

  button.addEventListener('click', () => setEditing(!editing));
  if (options.editOnClick) {
    preview.addEventListener('click', () => {
      if (!editing) setEditing(true);
    });
  }
  field.addEventListener('input', () => {
    const problem = options.validate?.(field.value) ?? null;
    setError(problem);
    if (!problem) block.commit(field.value);
  });
  field.addEventListener('keydown', (event) => {
    const save = event.key === 'Enter' && (event.metaKey || event.ctrlKey);
    if (event.key !== 'Escape' && !save) return;
    event.preventDefault();
    event.stopPropagation();
    setEditing(false);
    button.focus();
  });

  setEditing(false);
  options.render(source, block);
  const stopScroll = observeScroll(view, preview, options.tag);
  return block;
}
