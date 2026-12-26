import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  inject,
  viewChild,
} from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/** Menu of people that opens with `@`. It has the same keys as the `/` menu. */
@Component({
  selector: 'n-editor-mention-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (root.mentionState().open) {
      <div
        class="n-ed-slash n-ed-mention-menu"
        [style.top.px]="root.mentionState().top"
        [style.left.px]="root.mentionState().left"
      >
        <div class="n-ed-slash-head">
          <span>{{ root.messages.mention }}</span>
          <span class="n-ed-slash-query">&#64;{{ root.mentionState().query }}</span>
        </div>

        @if (root.filteredMentions().length === 0) {
          <div class="n-ed-slash-empty" role="status">{{ root.messages.noMentions(root.mentionState().query) }}</div>
        }
        <div
          #list
          class="n-ed-slash-list"
          role="listbox"
          [id]="root.uid + '-mention'"
          [attr.aria-label]="root.messages.mentionMenu"
        >
          @for (item of root.filteredMentions(); track item.id; let idx = $index) {
            <button
              type="button"
              role="option"
              tabindex="-1"
              class="n-ed-slash-item"
              [id]="root.uid + '-mention-' + idx"
              [class.is-selected]="idx === root.mentionSelectedIndex()"
              [attr.aria-selected]="idx === root.mentionSelectedIndex()"
              (mousedown)="$event.preventDefault()"
              (mousemove)="root.mentionSelectedIndex.set(idx)"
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
      </div>
    }
  `,
})
export class NEditorMentionMenu {
  protected readonly root = inject(NEditorRoot);
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');

  constructor() {
    afterRenderEffect(() => {
      this.root.mentionSelectedIndex();
      this.root.filteredMentions();
      this.list()
        ?.nativeElement.querySelector('.is-selected')
        ?.scrollIntoView({ block: 'nearest' });
    });
  }
}
