import type { Editor } from '@tiptap/core';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';

export interface TopLevelBlockInfo {
  index: number;
  pos: number;
  size: number;
  childCount: number;
}

/** Index of the top-level block that has the cursor. */
export function getActiveBlockIndex(editor: Editor): number {
  return editor.state.selection.$from.index(0);
}

/** Returns start position & node size of the top-level block at `index`. */
export function getTopLevelBlockInfo(editor: Editor, index: number): TopLevelBlockInfo | null {
  const doc = editor.state.doc;
  if (index < 0 || index >= doc.childCount) return null;
  let pos = 0;
  for (let i = 0; i < index; i++) {
    pos += doc.child(i).nodeSize;
  }
  const node = doc.child(index);
  return {
    index,
    pos,
    size: node.nodeSize,
    childCount: doc.childCount,
  };
}

/**
 * Resolves which top-level ProseMirror block sits under a vertical viewport coordinate (`clientY`),
 * returning its bounding rect and index for positioning the Notion `+ ⋮⋮` block handle.
 */
export function resolveTopLevelBlockAtY(
  editor: Editor,
  clientY: number,
): (TopLevelBlockInfo & { rect: DOMRect }) | null {
  const rootDom = editor.view.dom;
  const children = Array.from(rootDom.children) as HTMLElement[];
  const doc = editor.state.doc;
  if (children.length === 0 || doc.childCount === 0) return null;

  const limit = Math.min(children.length, doc.childCount);
  let pos = 0;
  for (let i = 0; i < limit; i++) {
    const el = children[i];
    const node = doc.child(i);
    const rect = el.getBoundingClientRect();
    if (clientY >= rect.top - 10 && clientY <= rect.bottom + 10) {
      return {
        index: i,
        pos,
        size: node.nodeSize,
        childCount: doc.childCount,
        rect,
      };
    }
    pos += node.nodeSize;
  }
  return null;
}

/**
 * Reorders a top-level ProseMirror block from `fromIndex` to `toIndex` via a single atomic transaction.
 * Used by both drag-and-drop and the accessible Move Up / Move Down block menu actions.
 */
export function moveTopLevelBlock(editor: Editor, fromIndex: number, toIndex: number): boolean {
  const doc = editor.state.doc;
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    fromIndex >= doc.childCount ||
    toIndex < 0 ||
    toIndex >= doc.childCount
  ) {
    return false;
  }

  // Only the block moves. The rest of the document keeps its state.
  const from = getTopLevelBlockInfo(editor, fromIndex) as TopLevelBlockInfo;
  const target = getTopLevelBlockInfo(editor, toIndex) as TopLevelBlockInfo;
  const moved = doc.child(fromIndex);
  const insertAt = toIndex > fromIndex ? target.pos + target.size - from.size : target.pos;
  const { from: selectionFrom } = editor.state.selection;
  const inside = selectionFrom > from.pos && selectionFrom < from.pos + from.size;
  const offset = inside ? selectionFrom - from.pos : 1;
  const tr = editor.state.tr
    .delete(from.pos, from.pos + from.size)
    .insert(insertAt, moved);
  tr.setSelection(
    moved.isAtom
      ? NodeSelection.create(tr.doc, insertAt)
      : TextSelection.near(tr.doc.resolve(insertAt + offset)),
  );

  editor.view.dispatch(tr.scrollIntoView());
  return true;
}

/** Duplicates the top-level block at `blockIndex` right below itself. */
export function duplicateTopLevelBlock(editor: Editor, blockIndex: number): boolean {
  const info = getTopLevelBlockInfo(editor, blockIndex);
  if (!info) return false;
  const node = editor.state.doc.child(blockIndex);
  const insertAt = info.pos + info.size;
  const tr = editor.state.tr.insert(insertAt, node.copy(node.content));
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}

/** Deletes the top-level block at `blockIndex` (keeps at least one empty paragraph). */
export function deleteTopLevelBlock(editor: Editor, blockIndex: number): boolean {
  const info = getTopLevelBlockInfo(editor, blockIndex);
  if (!info) return false;
  let tr = editor.state.tr.delete(info.pos, info.pos + info.size);
  if (tr.doc.childCount === 0) {
    const p = editor.schema.nodes['paragraph']?.create();
    if (p) tr = tr.insert(0, p);
  }
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}

/** Inserts a new paragraph directly below `blockIndex` and optionally triggers `/`. */
export function insertParagraphAfterBlock(
  editor: Editor,
  blockIndex: number,
  openSlash = true,
): boolean {
  const info = getTopLevelBlockInfo(editor, blockIndex);
  if (!info) return false;
  const insertAt = info.pos + info.size;
  const p = editor.schema.nodes['paragraph']?.create(
    null,
    openSlash ? editor.schema.text('/') : undefined,
  );
  if (!p) return false;
  let tr = editor.state.tr.insert(insertAt, p);
  const caretPos = insertAt + (openSlash ? 2 : 1);
  try {
    tr = tr.setSelection(TextSelection.create(tr.doc, caretPos));
  } catch {
    // ignore
  }
  editor.view.dispatch(tr.scrollIntoView());
  editor.view.focus();
  return true;
}
