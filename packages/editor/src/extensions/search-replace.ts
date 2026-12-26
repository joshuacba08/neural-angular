import { type Editor, Extension } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { type EditorState, Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export interface NEditorTextMatch {
  from: number;
  to: number;
}

export interface NEditorSearchOptions {
  /** Whether `A` and `a` are different. */
  matchCase?: boolean;
  /** Whether the match must not be part of a longer word. */
  wholeWord?: boolean;
}

/** Text of a paragraph with the position of each of its characters. */
function textOfBlock(block: ProseMirrorNode, start: number): { text: string; at: number[] } {
  let text = '';
  const at: number[] = [];
  block.forEach((child, offset) => {
    const value = child.isText ? (child.text ?? '') : '\ufffc';
    for (let i = 0; i < value.length; i++) at.push(start + offset + (child.isText ? i : 0));
    text += value;
  });
  return { text, at };
}

function findInDocument(
  doc: ProseMirrorNode,
  query: string,
  options: NEditorSearchOptions = {},
): NEditorTextMatch[] {
  if (!query.trim()) return [];
  const source = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const bounded = options.wholeWord
    ? `(?<![\\p{L}\\p{N}_])${source}(?![\\p{L}\\p{N}_])`
    : source;
  const pattern = new RegExp(bounded, options.matchCase ? 'gu' : 'giu');
  const matches: NEditorTextMatch[] = [];

  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    const { text, at } = textOfBlock(node, pos + 1);
    for (const match of text.matchAll(pattern)) {
      const from = at[match.index];
      const last = at[match.index + match[0].length - 1];
      if (from !== undefined && last !== undefined) matches.push({ from, to: last + 1 });
    }
    return false;
  });
  return matches;
}

/** Finds a text in the document, also when only part of it has a format. */
export function findEditorMatches(
  editor: Editor,
  query: string,
  options: NEditorSearchOptions = {},
): NEditorTextMatch[] {
  return findInDocument(editor.state.doc, query, options);
}

/** Opens the closed toggles around a position, so that it can be seen. */
function openTogglesAt(editor: Editor, pos: number): void {
  const $pos = editor.state.doc.resolve(pos);
  const tr = editor.state.tr;
  for (let depth = $pos.depth; depth > 0; depth--) {
    const node = $pos.node(depth);
    if (node.type.name === 'toggle' && node.attrs['open'] === false) {
      tr.setNodeMarkup($pos.before(depth), undefined, { ...node.attrs, open: true });
    }
  }
  if (tr.docChanged) editor.view.dispatch(tr.setMeta('addToHistory', false));
}

/** Selects a match and brings it into view. The focus stays where it is. */
export function selectEditorMatch(editor: Editor, match: NEditorTextMatch): void {
  openTogglesAt(editor, match.from);
  const { state, view } = editor;
  view.dispatch(
    state.tr.setSelection(TextSelection.create(state.doc, match.from, match.to)),
  );
  const { node } = view.domAtPos(match.from);
  const element = node.nodeType === 1 ? (node as Element) : node.parentElement;
  element?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

/** Replaces one match. */
export function replaceEditorMatch(
  editor: Editor,
  match: NEditorTextMatch,
  replacement: string,
): void {
  if (!editor.isEditable) return;
  editor.view.dispatch(editor.state.tr.insertText(replacement, match.from, match.to));
}

/** Replaces every match in one undo step. Returns how many there were. */
export function replaceAllEditorMatches(
  editor: Editor,
  query: string,
  replacement: string,
  options: NEditorSearchOptions = {},
): number {
  if (!editor.isEditable) return 0;
  const matches = findEditorMatches(editor, query, options);
  if (matches.length === 0) return 0;
  const tr = editor.state.tr;
  for (const match of [...matches].reverse()) {
    tr.insertText(replacement, match.from, match.to);
  }
  editor.view.dispatch(tr);
  return matches.length;
}

interface SearchState extends NEditorSearchOptions {
  query: string;
  active: number;
  decorations: DecorationSet;
}

const searchKey = new PluginKey<SearchState>('nEditorSearch');

function searchDecorations(state: EditorState, search: Omit<SearchState, 'decorations'>) {
  return DecorationSet.create(
    state.doc,
    findInDocument(state.doc, search.query, search).map((match, index) =>
      Decoration.inline(match.from, match.to, {
        class: index === search.active ? 'n-ed-match n-ed-match--active' : 'n-ed-match',
      }),
    ),
  );
}

/** Marks the matches of a search in the document, without changing it. */
export function highlightEditorMatches(
  editor: Editor,
  query: string,
  active = 0,
  options: NEditorSearchOptions = {},
): void {
  if (!searchKey.getState(editor.state)) return;
  editor.view.dispatch(
    editor.state.tr
      .setMeta(searchKey, { query, active, ...options })
      .setMeta('addToHistory', false),
  );
}

/** Draws the matches of `highlightEditorMatches()`. */
export const NSearchHighlightExtension = Extension.create({
  name: 'nSearchHighlight',

  addProseMirrorPlugins() {
    return [
      new Plugin<SearchState>({
        key: searchKey,
        state: {
          init: () => ({ query: '', active: 0, decorations: DecorationSet.empty }),
          apply: (tr, value, _old, state) => {
            const next = tr.getMeta(searchKey) as Omit<SearchState, 'decorations'> | undefined;
            if (!next && !(tr.docChanged && value.query)) return value;
            const search = next ?? value;
            return { ...search, decorations: searchDecorations(state, search) };
          },
        },
        props: {
          decorations: (state) => searchKey.getState(state)?.decorations,
        },
      }),
    ];
  },
});
