import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Contextual Table Operations toolbar (`<n-editor-table-menu>`) shown automatically
 * whenever the user's cursor sits inside a GFM table.
 */
@Component({
  selector: 'n-editor-table-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (root.isActive('table') && !root.sourceMode() && !root.readOnly()) {
      <div class="n-ed-table-bar" role="toolbar" aria-label="Table editing controls">
        <span class="n-ed-rich-tag">TABLE</span>
        <button type="button" class="n-ed-rich-btn" (mousedown)="$event.preventDefault()" (click)="run('addRowAfter')">+ Row</button>
        <button type="button" class="n-ed-rich-btn" (mousedown)="$event.preventDefault()" (click)="run('addColumnAfter')">+ Col</button>
        <button type="button" class="n-ed-rich-btn" (mousedown)="$event.preventDefault()" (click)="run('deleteRow')">- Row</button>
        <button type="button" class="n-ed-rich-btn" (mousedown)="$event.preventDefault()" (click)="run('deleteColumn')">- Col</button>
        <button type="button" class="n-ed-rich-btn" (mousedown)="$event.preventDefault()" (click)="run('toggleHeaderRow')">Header</button>
        <button type="button" class="n-ed-rich-btn n-ed-rich-btn--danger" (mousedown)="$event.preventDefault()" (click)="run('deleteTable')">Delete table</button>
      </div>
    }
  `,
})
export class NEditorTableMenu {
  protected readonly root = inject(NEditorRoot);

  protected run(action: string): void {
    const ed = this.root.editor();
    if (!ed) return;
    switch (action) {
      case 'addRowAfter': ed.chain().focus().addRowAfter().run(); break;
      case 'addColumnAfter': ed.chain().focus().addColumnAfter().run(); break;
      case 'deleteRow': ed.chain().focus().deleteRow().run(); break;
      case 'deleteColumn': ed.chain().focus().deleteColumn().run(); break;
      case 'toggleHeaderRow': ed.chain().focus().toggleHeaderRow().run(); break;
      case 'deleteTable': ed.chain().focus().deleteTable().run(); break;
    }
  }
}
