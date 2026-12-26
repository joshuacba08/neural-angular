import { createDocument, type Editor } from '@tiptap/core';
import { Fragment, type Node as ProseMirrorNode } from '@tiptap/pm/model';
import type { Transaction } from '@tiptap/pm/state';

import { jsonDocToMarkdown, markdownToHtml } from '../markdown/markdown-codec.js';

interface Block {
  node: ProseMirrorNode;
  pos: number;
  text: string;
}

function blocksOf(doc: ProseMirrorNode): Block[] {
  const blocks: Block[] = [];
  doc.forEach((node, pos) => {
    blocks.push({ node, pos, text: jsonDocToMarkdown(node.toJSON()) });
  });
  return blocks;
}

/** Part of the old blocks that changes for a part of the new ones. */
type Change = [from: number, to: number, newFrom: number, newTo: number];

/** Finds the blocks that changed between two documents. */
function findChanges(before: readonly Block[], after: readonly Block[]): Change[] {
  const same = (a: number, b: number) => before[a]?.text === after[b]?.text;
  let start = 0;
  while (start < before.length && start < after.length && same(start, start)) start++;
  let end = before.length;
  let newEnd = after.length;
  while (end > start && newEnd > start && same(end - 1, newEnd - 1)) {
    end--;
    newEnd--;
  }
  if (start === end && start === newEnd) return [];

  const rows = end - start;
  const columns = newEnd - start;
  // Two very different documents: one change is enough.
  if (rows * columns > 250_000) return [[start, end, start, newEnd]];

  // Longest list of blocks that both documents have.
  const lengths = Array.from({ length: rows + 1 }, () => new Uint16Array(columns + 1));
  const lengthAt = (row: number, column: number) => lengths[row]?.[column] ?? 0;
  for (let row = rows - 1; row >= 0; row--) {
    for (let column = columns - 1; column >= 0; column--) {
      (lengths[row] as Uint16Array)[column] = same(start + row, start + column)
        ? lengthAt(row + 1, column + 1) + 1
        : Math.max(lengthAt(row + 1, column), lengthAt(row, column + 1));
    }
  }

  const changes: Change[] = [];
  let row = 0;
  let column = 0;
  while (row < rows || column < columns) {
    if (row < rows && column < columns && same(start + row, start + column)) {
      row++;
      column++;
      continue;
    }
    const change: Change = [start + row, 0, start + column, 0];
    while (
      (row < rows || column < columns) &&
      !(row < rows && column < columns && same(start + row, start + column))
    ) {
      if (column === columns || (row < rows && lengthAt(row + 1, column) >= lengthAt(row, column + 1))) {
        row++;
      } else {
        column++;
      }
    }
    change[1] = start + row;
    change[3] = start + column;
    changes.push(change);
  }
  return changes;
}

/** Changes one block for another. Inside a block, only the letters that are different. */
function replaceBlock(tr: Transaction, from: Block, to: Block): void {
  const oldPart = Fragment.from(from.node);
  const newPart = Fragment.from(to.node);
  const end = from.pos + from.node.nodeSize;
  const diffStart = oldPart.findDiffStart(newPart, from.pos);
  const diffEnd = oldPart.findDiffEnd(newPart, end, from.pos + newPart.size);
  if (diffStart === null || !diffEnd) return;
  const overlap = Math.max(0, diffStart - Math.min(diffEnd.a, diffEnd.b));
  tr.replace(
    diffStart,
    diffEnd.a + overlap,
    tr.doc.copy(newPart).slice(diffStart - from.pos, diffEnd.b + overlap - from.pos),
  );
}

/**
 * Changes the document to match `markdown`. Only the parts that are different
 * change, so the cursor, the comments and the open blocks stay as they are.
 */
export function applyMarkdown(
  editor: Editor,
  markdown: string,
  options: { addToHistory?: boolean } = {},
): boolean {
  const { state, schema, view } = editor;
  // Markdown has no empty paragraphs, so the ones of the document do not count.
  const before = blocksOf(state.doc).filter((block) => block.text);
  const after = blocksOf(createDocument(markdownToHtml(markdown), schema)).filter(
    (block) => block.text,
  );
  const changes = findChanges(before, after);
  if (changes.length === 0) return false;

  const tr = state.tr;
  // From the end, so the positions of the blocks before are still right.
  for (const [from, to, newFrom, newTo] of changes.reverse()) {
    if (to - from === newTo - newFrom) {
      for (let i = to - from - 1; i >= 0; i--) {
        replaceBlock(tr, before[from + i] as Block, after[newFrom + i] as Block);
      }
      continue;
    }
    const last = before[to - 1];
    const next = before[from];
    const start = next?.pos ?? (last ? last.pos + last.node.nodeSize : 0);
    const end = to > from && last ? last.pos + last.node.nodeSize : start;
    const nodes = after.slice(newFrom, newTo).map((block) => block.node);
    // An empty document has an empty paragraph, and a document cannot be empty.
    const whole = before.length === 0 || (nodes.length === 0 && to - from === before.length);
    tr.replaceWith(
      whole ? 0 : start,
      whole ? state.doc.content.size : end,
      nodes.length ? nodes : whole ? (schema.nodes['paragraph']?.create() ?? []) : [],
    );
  }

  view.dispatch(
    tr
      .setMeta('preventUpdate', true)
      .setMeta('preventAutolink', true)
      .setMeta('addToHistory', options.addToHistory ?? true),
  );
  return true;
}
