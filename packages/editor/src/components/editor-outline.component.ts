import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Sidebar with the headings of the document. It marks the section that has the cursor.
 */
@Component({
  selector: 'n-editor-outline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'n-ed-outline',
    '[attr.hidden]': '!root.showOutline() ? "" : null',
  },
  template: `
    <div class="n-ed-outline-head">
      <span>{{ root.messages.outline }}</span>
      <span class="n-ed-outline-count">{{ root.headings().length }}</span>
    </div>

    @if (root.headings().length === 0) {
      <p class="n-ed-outline-empty">{{ root.messages.outlineEmpty }}</p>
    } @else {
      <nav [attr.aria-label]="root.messages.outline" class="n-ed-outline-nav">
        @for (item of root.headings(); track item.id) {
          <button
            type="button"
            class="n-ed-outline-link"
            [attr.data-level]="item.level"
            [class.is-active]="item.id === root.activeHeadingId()"
            [attr.aria-current]="item.id === root.activeHeadingId() ? 'location' : null"
            [title]="item.text"
            (click)="root.jumpToHeading(item)"
          >
            {{ item.text }}
          </button>
        }
      </nav>
    }
  `,
})
export class NEditorOutline {
  protected readonly root = inject(NEditorRoot);
}
