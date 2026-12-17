import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Interactive `@mention` autocomplete popover triggered by typing `@` in a paragraph.
 */
@Component({
  selector: 'n-editor-mention-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (root.mentionState().open) {
      <div
        class="n-ed-slash n-ed-mention-menu"
        role="listbox"
        aria-label="Mention teammate or agent"
        [style.top.px]="root.mentionState().top"
        [style.left.px]="root.mentionState().left"
      >
        <div class="n-ed-slash-head">
          <span>MENTION</span>
          <span class="n-ed-slash-query">&#64;{{ root.mentionState().query }}</span>
        </div>

        @if (root.filteredMentions().length === 0) {
          <div class="n-ed-slash-empty">No matches for "&#64;{{ root.mentionState().query }}"</div>
        } @else {
          <div class="n-ed-slash-list">
            @for (item of root.filteredMentions(); track item.id; let idx = $index) {
              <button
                type="button"
                role="option"
                class="n-ed-slash-item"
                [class.is-selected]="idx === root.mentionSelectedIndex()"
                [attr.aria-selected]="idx === root.mentionSelectedIndex()"
                (mousedown)="$event.preventDefault()"
                (mouseenter)="root.mentionSelectedIndex.set(idx)"
                (click)="root.runMentionInsert(item)"
              >
                <span class="n-ed-mention-avatar" aria-hidden="true">
                  {{ item.avatar || item.label.slice(0, 2).toUpperCase() }}
                </span>
                <span class="n-ed-slash-copy">
                  <strong>{{ item.label }}</strong>
                  <small>&#64;{{ item.handle }}@if (item.role) { · {{ item.role }} }</small>
                </span>
              </button>
            }
          </div>
        }
      </div>
    }
  `,
})
export class NEditorMentionMenu {
  protected readonly root = inject(NEditorRoot);
}
