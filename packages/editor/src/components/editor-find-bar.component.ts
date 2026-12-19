import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Built-in Find & Replace bar (`<n-editor-find-bar>`) with live match counting,
 * Prev/Next navigation, single Replace, and undo-safe Replace All.
 */
@Component({
  selector: 'n-editor-find-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (root.findState().open && !root.sourceMode()) {
      <div class="n-ed-findbar" role="search" aria-label="Find and replace in document">
        <div class="n-ed-find-row">
          <input
            type="text"
            class="n-ed-find-input"
            placeholder="Find in document…"
            [value]="root.findState().query"
            (input)="onQuery($event)"
            (keydown.enter)="root.stepFindMatch(1)"
            (keydown.escape)="root.closeFindBar()"
          />
          <span class="n-ed-find-count">
            {{
              root.findState().matchCount > 0
                ? (root.findState().activeIndex + 1) + ' / ' + root.findState().matchCount
                : '0 / 0'
            }}
          </span>
          <button type="button" class="n-ed-rich-btn" (click)="root.stepFindMatch(-1)" title="Previous match">↑</button>
          <button type="button" class="n-ed-rich-btn" (click)="root.stepFindMatch(1)" title="Next match">↓</button>
        </div>

        <div class="n-ed-find-row">
          <input
            type="text"
            class="n-ed-find-input"
            placeholder="Replace with…"
            [value]="root.findState().replacement"
            (input)="onReplace($event)"
            (keydown.escape)="root.closeFindBar()"
          />
          <button type="button" class="n-ed-rich-btn" (click)="root.replaceCurrentMatch()">Replace</button>
          <button type="button" class="n-ed-rich-btn" (click)="root.replaceAllMatches()">All</button>
          <button type="button" class="n-ed-ai-close" (click)="root.closeFindBar()" aria-label="Close find bar">✕</button>
        </div>
      </div>
    }
  `,
})
export class NEditorFindBar {
  protected readonly root = inject(NEditorRoot);

  protected onQuery(event: Event): void {
    this.root.setFindQuery((event.target as HTMLInputElement | null)?.value ?? '');
  }

  protected onReplace(event: Event): void {
    this.root.setFindReplacement((event.target as HTMLInputElement | null)?.value ?? '');
  }
}
