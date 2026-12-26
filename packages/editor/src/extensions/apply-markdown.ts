import { createDocument, type Editor } from '@tiptap/core';
import { Fragment, type Node as ProseMirrorNode } from '@tiptap/pm/model';

import { jsonDocToMarkdown, markdownToHtml } from '../markdown/markdown-codec.js';

const blocksOf = (doc: ProseMirrorNode): { node: ProseMirrorNode; pos: number; text: string }[] => {
  const blocks: { node: ProseMirrorNode; pos: number; text: string }[] = [];
  doc.forEach((node, pos) => {
    blocks.push({ node, pos, text: jsonDocToMarkdown(node.toJSON()) });
  });
  return blocks;
};

/**
 * Changes the document to match `markdown`. Only the part that is different
 * changes, so the cursor, the comments and the open blocks stay as they are.
 */
export function applyMarkdown(
  editor: Editor,
  markdown: string,
  options: { addToHistory?: boolean } = {},
): boolean {
  const { state, schema, view } = editor;
  const next = createDocument(markdownToHtml(markdown), schema);
  const before = blocksOf(state.doc);
  const after = blocksOf(next).filter((block) => block.text);

  // Markdown has no empty paragraphs, so the ones of the document do not count.
  let start = 0;
  let same = 0;
  while (start < before.length) {
    const text = before[start]?.text;
    if (text && text !== after[same]?.text) break;
    if (text) same++;
    start++;
  }
  let end = before.length;
  let tail = after.length;
  while (end > start) {
    const text = before[end - 1]?.text;
    if (text && (tail <= same || text !== after[tail - 1]?.text)) break;
    if (text) tail--;
    end--;
  }
  if (start === end && same === tail) return false;

  const from = before[start]?.pos ?? state.doc.content.size;
  const last = before[end - 1];
  const to = end > start && last ? last.pos + last.node.nodeSize : from;
  const oldPart = Fragment.from(before.slice(start, end).map((block) => block.node));
  const newPart = Fragment.from(after.slice(same, tail).map((block) => block.node));
  const tr = state.tr;

  // Inside one block, change only the letters that are different.
  const diffStart = oldPart.childCount === 1 ? oldPart.findDiffStart(newPart, from) : null;
  const diffEnd = oldPart.findDiffEnd(newPart, to, from + newPart.size);
  if (diffStart !== null && diffEnd && newPart.childCount === 1) {
    const overlap = Math.max(0, diffStart - Math.min(diffEnd.a, diffEnd.b));
    const wrapped = next.copy(newPart);
    tr.replace(
      diffStart,
      diffEnd.a + overlap,
      wrapped.slice(diffStart - from, diffEnd.b + overlap - from),
    );
  } else {
    tr.replaceWith(from, to, newPart);
  }

  view.dispatch(
    tr.setMeta('preventUpdate', true).setMeta('addToHistory', options.addToHistory ?? true),
  );
  return true;
}
