import type { Editor } from '@tiptap/core';

export interface NEditorTextMatch {
  from: number;
  to: number;
}

/** Finds all case-insensitive occurrences of `query` across ProseMirror text nodes. */
export function findEditorMatches(editor: Editor, query: string): NEditorTextMatch[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];

  const matches: NEditorTextMatch[] = [];
  editor.state.doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    const hay = node.text.toLowerCase();
    let idx = hay.indexOf(needle);
    while (idx !== -1) {
      matches.push({ from: pos + idx, to: pos + idx + needle.length });
      idx = hay.indexOf(needle, idx + needle.length);
    }
  });
  return matches;
}

/** Selects and scrolls a matched range into view. */
export function selectEditorMatch(editor: Editor, match: NEditorTextMatch): void {
  editor.chain().focus().setTextSelection(match).scrollIntoView().run();
}

/** Replaces a single match range via an undo-safe transaction. */
export function replaceEditorMatch(
  editor: Editor,
  match: NEditorTextMatch,
  replacement: string,
): void {
  const tr = editor.state.tr.insertText(replacement, match.from, match.to);
  editor.view.dispatch(tr.scrollIntoView());
}

/** Replaces all occurrences of `query` in reverse document order inside a single atomic transaction. */
export function replaceAllEditorMatches(
  editor: Editor,
  query: string,
  replacement: string,
): number {
  const matches = findEditorMatches(editor, query);
  if (matches.length === 0) return 0;

  let tr = editor.state.tr;
  for (let i = matches.length - 1; i >= 0; i--) {
    const m = matches[i];
    tr = tr.insertText(replacement, m.from, m.to);
  }
  editor.view.dispatch(tr.scrollIntoView());
  return matches.length;
}

/** Removes all inline `comment` marks matching `commentId` from the document. */
export function removeCommentMarkById(editor: Editor, commentId: string): boolean {
  const markType = editor.schema.marks['comment'];
  if (!markType) return false;
  let tr = editor.state.tr;
  let removed = false;
  editor.state.doc.descendants((node, pos) => {
    if (!node.isText) return;
    const match = node.marks.find(
      (m) => m.type === markType && String(m.attrs['commentId']) === commentId,
    );
    if (match) {
      tr = tr.removeMark(pos, pos + node.nodeSize, match);
      removed = true;
    }
  });
  if (removed) {
    editor.view.dispatch(tr);
  }
  return removed;
}

/** Selects and scrolls the first highlighted passage matching `commentId`. */
export function jumpToCommentMark(editor: Editor, commentId: string): boolean {
  const markType = editor.schema.marks['comment'];
  if (!markType) return false;
  let found: { from: number; to: number } | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (found || !node.isText) return;
    const match = node.marks.find(
      (m) => m.type === markType && String(m.attrs['commentId']) === commentId,
    );
    if (match) {
      found = { from: pos, to: pos + node.nodeSize };
    }
  });
  if (!found) return false;
  editor.chain().focus().setTextSelection(found).scrollIntoView().run();
  return true;
}
