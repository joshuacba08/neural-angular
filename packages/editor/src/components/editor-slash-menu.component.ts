import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Notion-style `/` command palette triggered by typing `/` in a paragraph.
 * Supports keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`) and mouse click.
 */
@Component({
  selector: 'n-editor-slash-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (root.slashState().open) {
      <div
        class="n-ed-slash"
        role="listbox"
        aria-label="Insert block commands"
        [style.top.px]="root.slashState().top"
        [style.left.px]="root.slashState().left"
      >
        <div class="n-ed-slash-head">
          <span>INSERT BLOCK</span>
          <span class="n-ed-slash-query">/{{ root.slashState().query }}</span>
        </div>

        @if (root.filteredSlashCommands().length === 0) {
          <div class="n-ed-slash-empty">No blocks match "/{{ root.slashState().query }}"</div>
        } @else {
          <div class="n-ed-slash-list">
            @for (cmd of root.filteredSlashCommands(); track cmd.id; let idx = $index) {
              <button
                type="button"
                role="option"
                class="n-ed-slash-item"
                [class.is-selected]="idx === root.slashSelectedIndex()"
                [attr.aria-selected]="idx === root.slashSelectedIndex()"
                (mousedown)="$event.preventDefault()"
                (mouseenter)="root.slashSelectedIndex.set(idx)"
                (click)="root.runSlashCommand(cmd)"
              >
                <span class="n-ed-slash-icon" aria-hidden="true">{{ cmd.icon }}</span>
                <span class="n-ed-slash-copy">
                  <strong>{{ cmd.title }}</strong>
                  <small>{{ cmd.description }}</small>
                </span>
                @if (cmd.shortcut) {
                  <kbd class="n-ed-slash-kbd">{{ cmd.shortcut }}</kbd>
                }
              </button>
            }
          </div>
        }
      </div>
    }
  `,
})
export class NEditorSlashMenu {
  protected readonly root = inject(NEditorRoot);
}
