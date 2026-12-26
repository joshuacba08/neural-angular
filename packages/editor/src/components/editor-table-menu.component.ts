import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';
import { NEditorToolbarKeys } from './toolbar-keys.directive.js';

type TableAction =
  | 'addRowAfter'
  | 'addColumnAfter'
  | 'deleteRow'
  | 'deleteColumn'
  | 'toggleHeaderRow'
  | 'deleteTable';

/** Bar with the row and column actions. It shows while the cursor is in a table. */
@Component({
  selector: 'n-editor-table-menu',
  standalone: true,
  imports: [NEditorToolbarKeys],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (root.canEdit() && root.isActive('table')) {
      <div class="n-ed-table-bar" role="toolbar" nEdToolbarKeys [attr.aria-label]="root.messages.tableToolbar">
        <span class="n-ed-rich-tag" aria-hidden="true">{{ root.messages.tableTag }}</span>
        @for (item of actions; track item.action) {
          <button
            type="button"
            class="n-ed-rich-btn"
            [class.n-ed-rich-btn--danger]="item.action === 'deleteTable'"
            (mousedown)="$event.preventDefault()"
            (click)="run(item.action)"
          >{{ item.label }}</button>
        }
      </div>
    }
  `,
})
export class NEditorTableMenu {
  protected readonly root = inject(NEditorRoot);

  protected readonly actions: readonly { action: TableAction; label: string }[] = [
    { action: 'addRowAfter', label: this.root.messages.addRow },
    { action: 'addColumnAfter', label: this.root.messages.addColumn },
    { action: 'deleteRow', label: this.root.messages.deleteRow },
    { action: 'deleteColumn', label: this.root.messages.deleteColumn },
    { action: 'toggleHeaderRow', label: this.root.messages.headerRow },
    { action: 'deleteTable', label: this.root.messages.deleteTable },
  ];

  protected run(action: TableAction): void {
    if (this.root.canEdit()) this.root.editor()?.chain().focus()[action]().run();
  }
}
