import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Typora-style bottom status bar showing live word count, reading time,
 * Focus Mode toggle, Outline toggle, and instant WYSIWYG ↔ Markdown Source switch.
 */
@Component({
  selector: 'n-editor-status-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'n-ed-status',
  },
  template: `
    <div class="n-ed-status-left">
      <button
        type="button"
        class="n-ed-status-btn"
        [class.is-active]="root.showOutline()"
        (click)="root.showOutline.set(!root.showOutline())"
        title="Toggle Outline sidebar"
      >
        Outline
      </button>
      <button
        type="button"
        class="n-ed-status-btn"
        [class.is-active]="root.focusMode()"
        (click)="root.focusMode.set(!root.focusMode())"
        title="Typora Focus Mode (dims surrounding blocks)"
      >
        Focus
      </button>
      <button
        type="button"
        class="n-ed-status-btn"
        [class.is-active]="root.sourceMode()"
        (click)="root.toggleSourceMode()"
        title="Toggle WYSIWYG vs. raw Markdown source"
      >
        {{ root.sourceMode() ? 'WYSIWYG' : 'Markdown Source' }}
      </button>
    </div>

    <div class="n-ed-status-right">
      <span>{{ root.stats().words }} words</span>
      <span aria-hidden="true">·</span>
      <span>{{ root.stats().characters }} chars</span>
      <span aria-hidden="true">·</span>
      <span>{{ root.stats().readingTimeMinutes }} min read</span>
    </div>
  `,
})
export class NEditorStatusBar {
  protected readonly root = inject(NEditorRoot);
}
