import type { Editor } from '@tiptap/core';

import type { NEditorCommentThread } from '../types.js';
import { findEditorMatches, type NEditorTextMatch, selectEditorMatch } from './search-replace.js';

/** Finds the text that has the mark of a comment. */
function findCommentRange(editor: Editor, commentId: string): NEditorTextMatch | null {
  let range: NEditorTextMatch | null = null;
  editor.state.doc.descendants((node, pos) => {
    const marked = node.marks.some(
      (mark) => mark.type.name === 'comment' && String(mark.attrs['commentId']) === commentId,
    );
    if (!marked) return;
    range = { from: range?.from ?? pos, to: pos + node.nodeSize };
  });
  return range;
}

/** Removes the mark of a comment from the document. */
export function removeCommentMarkById(editor: Editor, commentId: string): boolean {
  const tr = editor.state.tr;
  editor.state.doc.descendants((node, pos) => {
    node.marks.forEach((mark) => {
      if (mark.type.name === 'comment' && String(mark.attrs['commentId']) === commentId) {
        tr.removeMark(pos, pos + node.nodeSize, mark);
      }
    });
  });
  if (!tr.docChanged) return false;
  editor.view.dispatch(tr);
  return true;
}

/** Selects the text of a comment and brings it into view. */
export function jumpToCommentMark(editor: Editor, commentId: string): boolean {
  const range = findCommentRange(editor, commentId);
  if (!range) return false;
  selectEditorMatch(editor, range);
  editor.view.focus();
  return true;
}

/**
 * Marks the text of the comments that have no mark. Markdown does not keep the
 * marks, so the quote of each comment says where it goes. The marks of comments
 * that no longer exist are removed.
 */
export function syncCommentMarks(
  editor: Editor,
  comments: readonly NEditorCommentThread[],
): void {
  const type = editor.schema.marks['comment'];
  if (!type) return;
  const known = new Map(comments.map((comment) => [comment.id, comment]));
  const marked = new Set<string>();
  const tr = editor.state.tr;

  editor.state.doc.descendants((node, pos) => {
    node.marks.forEach((mark) => {
      if (mark.type !== type) return;
      const comment = known.get(String(mark.attrs['commentId']));
      if (!comment) {
        tr.removeMark(pos, pos + node.nodeSize, mark);
        return;
      }
      marked.add(comment.id);
      if (Boolean(mark.attrs['resolved']) !== comment.resolved) {
        tr.addMark(
          pos,
          pos + node.nodeSize,
          type.create({ commentId: comment.id, resolved: comment.resolved }),
        );
      }
    });
  });

  for (const comment of comments) {
    if (marked.has(comment.id)) continue;
    const quote = comment.quote.replace(/…$/, '').trim();
    const match = findEditorMatches(editor, quote, { matchCase: true })[0];
    if (match) {
      tr.addMark(
        match.from,
        match.to,
        type.create({ commentId: comment.id, resolved: comment.resolved }),
      );
    }
  }

  if (tr.docChanged) {
    editor.view.dispatch(tr.setMeta('addToHistory', false).setMeta('preventUpdate', true));
  }
}
