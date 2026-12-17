import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Classic top formatting toolbar (active in `mode="classic"` or usable standalone inside `<n-editor-root>`).
 */
@Component({
  selector: 'n-editor-toolbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'n-ed-toolbar',
    role: 'toolbar',
    'aria-label': 'Text formatting toolbar',
  },
  template: `
    <div class="n-ed-tb-group">
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('heading', { level: 1 })" (mousedown)="$event.preventDefault()" (click)="cmd('h1')" title="Heading 1">H1</button>
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('heading', { level: 2 })" (mousedown)="$event.preventDefault()" (click)="cmd('h2')" title="Heading 2">H2</button>
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('heading', { level: 3 })" (mousedown)="$event.preventDefault()" (click)="cmd('h3')" title="Heading 3">H3</button>
    </div>

    <span class="n-ed-tb-sep" aria-hidden="true"></span>

    <div class="n-ed-tb-group">
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('bold')" (mousedown)="$event.preventDefault()" (click)="cmd('bold')" title="Bold (Ctrl+B)"><strong>B</strong></button>
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('italic')" (mousedown)="$event.preventDefault()" (click)="cmd('italic')" title="Italic (Ctrl+I)"><em>I</em></button>
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('underline')" (mousedown)="$event.preventDefault()" (click)="cmd('underline')" title="Underline (Ctrl+U)"><u>U</u></button>
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('strike')" (mousedown)="$event.preventDefault()" (click)="cmd('strike')" title="Strikethrough"><s>S</s></button>
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('code')" (mousedown)="$event.preventDefault()" (click)="cmd('code')" title="Inline code">&lt;/&gt;</button>
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('highlight')" (mousedown)="$event.preventDefault()" (click)="cmd('highlight')" title="Highlight">HL</button>
    </div>

    <span class="n-ed-tb-sep" aria-hidden="true"></span>

    <div class="n-ed-tb-group">
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('bulletList')" (mousedown)="$event.preventDefault()" (click)="cmd('bullet')" title="Bullet list">• List</button>
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('orderedList')" (mousedown)="$event.preventDefault()" (click)="cmd('ordered')" title="Numbered list">1. List</button>
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('taskList')" (mousedown)="$event.preventDefault()" (click)="cmd('task')" title="Task checklist">☑ Tasks</button>
    </div>

    <span class="n-ed-tb-sep" aria-hidden="true"></span>

    <div class="n-ed-tb-group">
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('callout')" (mousedown)="$event.preventDefault()" (click)="cmd('callout')" title="Callout note">Callout</button>
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('blockquote')" (mousedown)="$event.preventDefault()" (click)="cmd('quote')" title="Blockquote">Quote</button>
      <button type="button" class="n-ed-tb-btn" [class.is-active]="root.isActive('codeBlock')" (mousedown)="$event.preventDefault()" (click)="cmd('codeBlock')" title="Code block">Code</button>
      <button type="button" class="n-ed-tb-btn" (mousedown)="$event.preventDefault()" (click)="cmd('table')" title="Insert 3×3 table">Table</button>
      <button type="button" class="n-ed-tb-btn" (mousedown)="$event.preventDefault()" (click)="cmd('hr')" title="Divider">—</button>
    </div>

    <div class="n-ed-tb-spacer"></div>

    <div class="n-ed-tb-group">
      <button type="button" class="n-ed-tb-btn" (mousedown)="$event.preventDefault()" (click)="cmd('undo')" title="Undo (Ctrl+Z)">↶</button>
      <button type="button" class="n-ed-tb-btn" (mousedown)="$event.preventDefault()" (click)="cmd('redo')" title="Redo (Ctrl+Y)">↷</button>
    </div>
  `,
})
export class NEditorToolbar {
  protected readonly root = inject(NEditorRoot);

  protected cmd(action: string): void {
    const ed = this.root.editor();
    if (!ed || this.root.sourceMode()) return;

    switch (action) {
      case 'h1':
        ed.chain().focus().toggleHeading({ level: 1 }).run();
        break;
      case 'h2':
        ed.chain().focus().toggleHeading({ level: 2 }).run();
        break;
      case 'h3':
        ed.chain().focus().toggleHeading({ level: 3 }).run();
        break;
      case 'bold':
        ed.chain().focus().toggleBold().run();
        break;
      case 'italic':
        ed.chain().focus().toggleItalic().run();
        break;
      case 'underline':
        ed.chain().focus().toggleUnderline().run();
        break;
      case 'strike':
        ed.chain().focus().toggleStrike().run();
        break;
      case 'code':
        ed.chain().focus().toggleCode().run();
        break;
      case 'highlight':
        ed.chain().focus().toggleHighlight().run();
        break;
      case 'bullet':
        ed.chain().focus().toggleBulletList().run();
        break;
      case 'ordered':
        ed.chain().focus().toggleOrderedList().run();
        break;
      case 'task':
        ed.chain().focus().toggleTaskList().run();
        break;
      case 'callout':
        ed.chain().focus().toggleCallout({ tone: 'info' }).run();
        break;
      case 'quote':
        ed.chain().focus().toggleBlockquote().run();
        break;
      case 'codeBlock':
        ed.chain().focus().toggleCodeBlock().run();
        break;
      case 'table':
        ed.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
        break;
      case 'hr':
        ed.chain().focus().setHorizontalRule().run();
        break;
      case 'undo':
        ed.chain().focus().undo().run();
        break;
      case 'redo':
        ed.chain().focus().redo().run();
        break;
      default:
        break;
    }
  }
}
