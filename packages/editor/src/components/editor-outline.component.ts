import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Typora-style collapsible Table of Contents sidebar reacting live to document headings.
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
      <span>OUTLINE</span>
      <span class="n-ed-outline-count">{{ root.headings().length }}</span>
    </div>

    @if (root.headings().length === 0) {
      <p class="n-ed-outline-empty">Add headings (#, ##, ###) to populate your live outline.</p>
    } @else {
      <nav aria-label="Document outline" class="n-ed-outline-nav">
        @for (item of root.headings(); track item.id) {
          <button
            type="button"
            class="n-ed-outline-link"
            [attr.data-level]="item.level"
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
