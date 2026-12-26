import type { Editor } from '@tiptap/core';
import type { Transaction } from '@tiptap/pm/state';

import type { NEditorImageUploadHandler } from '../types.js';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('The image could not be read.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads the images of `files` with `uploadImage` and inserts them. Without it,
 * they are embedded in the document. `onError` receives the ones that fail.
 */
export async function handleEditorImageFiles(
  editor: Editor,
  files: readonly File[],
  uploadImage?: NEditorImageUploadHandler,
  insertPos?: number,
  onError?: (error: unknown, file: File) => void,
): Promise<boolean> {
  const images = files.filter((f) => f.type.startsWith('image/'));
  if (images.length === 0) return false;

  // People can keep writing during the upload, so the position moves with the text.
  let pos = insertPos ?? editor.state.selection.to;
  const follow = ({ transaction }: { transaction: Transaction }) => {
    pos = transaction.mapping.map(pos);
  };
  editor.on('transaction', follow);
  try {
    for (const file of images) {
      try {
        const src = uploadImage ? await uploadImage(file) : await readFileAsDataUrl(file);
        if (!src || editor.isDestroyed) continue;
        const alt = file.name.replace(/\.[^.]+$/, '');
        editor.commands.insertContentAt(Math.min(pos, editor.state.doc.content.size), {
          type: 'image',
          attrs: { src, alt },
        });
      } catch (error) {
        onError?.(error, file);
      }
    }
  } finally {
    editor.off('transaction', follow);
  }
  return true;
}

/** Opens the file picker of the system and returns the images that people choose. */
export function pickImageFiles(doc: Document): Promise<File[]> {
  return new Promise((resolve) => {
    const input = doc.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.addEventListener('change', () => resolve(Array.from(input.files ?? [])));
    input.addEventListener('cancel', () => resolve([]));
    input.click();
  });
}
