import type { Editor } from '@tiptap/core';

import type { NEditorImageUploadHandler } from '../types.js';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read dropped image file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Handles pasted or dropped image files by delegating to a custom `uploadImage`
 * hook (e.g., S3/Cloudflare/Vercel Blob) or falling back to an inline DataURL.
 */
export async function handleEditorImageFiles(
  editor: Editor,
  files: readonly File[],
  uploadImage?: NEditorImageUploadHandler,
  insertPos?: number,
): Promise<boolean> {
  const images = files.filter((f) => f.type.startsWith('image/'));
  if (images.length === 0) return false;

  for (const file of images) {
    try {
      const src = uploadImage ? await uploadImage(file) : await readFileAsDataUrl(file);
      if (!src) continue;
      const alt = file.name.replace(/\.[^.]+$/, '');
      if (typeof insertPos === 'number') {
        editor
          .chain()
          .focus()
          .insertContentAt(insertPos, { type: 'image', attrs: { src, alt } })
          .run();
      } else {
        editor.chain().focus().setImage({ src, alt }).run();
      }
    } catch {
      // Ignore individual failed uploads without crashing the editor session
    }
  }
  return true;
}
