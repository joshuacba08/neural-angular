import type { Editor } from '@tiptap/core';

/** Actions of the toolbar and the selection menu. */
export type EditorAction =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'code'
  | 'highlight'
  | 'bullet'
  | 'ordered'
  | 'task'
  | 'callout'
  | 'quote'
  | 'codeBlock'
  | 'table'
  | 'hr'
  | 'undo'
  | 'redo';

export function runEditorAction(editor: Editor, action: EditorAction): void {
  const chain = editor.chain().focus();
  switch (action) {
    case 'h1':
    case 'h2':
    case 'h3':
      chain.toggleHeading({ level: Number(action[1]) as 1 | 2 | 3 }).run();
      break;
    case 'bold':
      chain.toggleBold().run();
      break;
    case 'italic':
      chain.toggleItalic().run();
      break;
    case 'underline':
      chain.toggleUnderline().run();
      break;
    case 'strike':
      chain.toggleStrike().run();
      break;
    case 'code':
      chain.toggleCode().run();
      break;
    case 'highlight':
      chain.toggleHighlight().run();
      break;
    case 'bullet':
      chain.toggleBulletList().run();
      break;
    case 'ordered':
      chain.toggleOrderedList().run();
      break;
    case 'task':
      chain.toggleTaskList().run();
      break;
    case 'callout':
      chain.toggleCallout({ tone: 'info' }).run();
      break;
    case 'quote':
      chain.toggleBlockquote().run();
      break;
    case 'codeBlock':
      chain.toggleCodeBlock().run();
      break;
    case 'table':
      chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
      break;
    case 'hr':
      chain.setHorizontalRule().run();
      break;
    case 'undo':
      chain.undo().run();
      break;
    case 'redo':
      chain.redo().run();
      break;
  }
}
