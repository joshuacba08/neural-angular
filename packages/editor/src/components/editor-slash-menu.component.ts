import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  inject,
  viewChild,
} from '@angular/core';

import type { NEditorSlashCommand } from '../types.js';
import { NEditorRoot } from './editor-root.component.js';

/**
 * Menu of blocks that opens with `/`. The focus stays in the document: the arrow
 * keys choose a block, Enter or Tab inserts it, and Escape closes the menu.
 */
@Component({
  selector: 'n-editor-slash-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (root.slashState().open) {
      <div
        class="n-ed-slash"
        [style.top.px]="root.slashState().top"
        [style.left.px]="root.slashState().left"
      >
        <div class="n-ed-slash-head">
          <span>{{ root.messages.insertBlock }}</span>
          <span class="n-ed-slash-query">/{{ root.slashState().query }}</span>
        </div>

        @if (root.filteredSlashCommands().length === 0) {
          <div class="n-ed-slash-empty" role="status">{{ root.messages.noBlocks(root.slashState().query) }}</div>
        }
        <div
          #list
          class="n-ed-slash-list"
          role="listbox"
          [id]="root.uid + '-slash'"
          [attr.aria-label]="root.messages.insertBlockMenu"
        >
          @for (cmd of root.filteredSlashCommands(); track cmd.id; let idx = $index) {
            @if (startsGroup(cmd, idx)) {
              <div class="n-ed-slash-group" role="presentation">{{ groupName(cmd) }}</div>
            }
            <button
              type="button"
              role="option"
              tabindex="-1"
              class="n-ed-slash-item"
              [id]="root.uid + '-slash-' + idx"
              [class.is-selected]="idx === root.slashSelectedIndex()"
              [attr.aria-selected]="idx === root.slashSelectedIndex()"
              (mousedown)="$event.preventDefault()"
              (mousemove)="root.slashSelectedIndex.set(idx)"
              (click)="root.runSlashCommand(cmd)"
            >
              <span class="n-ed-slash-icon" aria-hidden="true">{{ cmd.icon }}</span>
              <span class="n-ed-slash-copy">
                <strong>{{ cmd.title }}</strong>
                <small>{{ cmd.description }}</small>
              </span>
              @if (cmd.shortcut) {
                <kbd class="n-ed-slash-kbd" aria-hidden="true">{{ cmd.shortcut }}</kbd>
              }
            </button>
          }
        </div>
      </div>
    }
  `,
})
export class NEditorSlashMenu {
  protected readonly root = inject(NEditorRoot);
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');

  constructor() {
    afterRenderEffect(() => {
      const list = this.list()?.nativeElement;
      const index = this.root.slashSelectedIndex();
      this.root.filteredSlashCommands();
      if (!list) return;
      if (index === 0) list.scrollTop = 0;
      list.querySelector('.is-selected')?.scrollIntoView({ block: 'nearest' });
    });
  }

  /** The groups only show without a search, because a search sorts by relevance. */
  protected startsGroup(command: NEditorSlashCommand, index: number): boolean {
    if (this.root.slashState().query) return false;
    return this.root.filteredSlashCommands()[index - 1]?.group !== command.group;
  }

  protected groupName(command: NEditorSlashCommand): string {
    return this.root.messages.commandGroups[command.group] ?? command.group;
  }
}
