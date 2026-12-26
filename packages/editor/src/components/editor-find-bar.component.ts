import {
  ChangeDetectionStrategy,
  Component,
  effect,
  type ElementRef,
  inject,
  untracked,
  viewChild,
} from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Find and replace bar. It marks the matches in the document and keeps the focus
 * while people write. Enter goes to the next match and Shift+Enter to the previous.
 */
@Component({
  selector: 'n-editor-find-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let text = root.messages;
    @let find = root.findState();
    @if (find.open && !root.sourceMode()) {
      <div
        class="n-ed-findbar"
        role="search"
        [attr.aria-label]="text.findBar"
        (keydown.escape)="$event.preventDefault(); root.closeFindBar()"
      >
        <div class="n-ed-find-row">
          <input
            #query
            type="text"
            class="n-ed-find-input"
            [placeholder]="text.find"
            [attr.aria-label]="text.find"
            [value]="find.query"
            (input)="root.setFindQuery(query.value)"
            (keydown.enter)="$event.preventDefault(); root.stepFindMatch(1)"
            (keydown.shift.enter)="$event.preventDefault(); root.stepFindMatch(-1)"
          />
          <span class="n-ed-find-count" role="status">{{
            find.query.trim() ? text.matches(find.matchCount ? find.activeIndex + 1 : 0, find.matchCount) : ''
          }}</span>
          <button type="button" class="n-ed-rich-btn" [class.is-active]="find.matchCase" [attr.aria-pressed]="find.matchCase" [title]="text.matchCase" [attr.aria-label]="text.matchCase" (click)="root.setFindOptions({ matchCase: !find.matchCase })">Aa</button>
          <button type="button" class="n-ed-rich-btn" [class.is-active]="find.wholeWord" [attr.aria-pressed]="find.wholeWord" [title]="text.wholeWord" [attr.aria-label]="text.wholeWord" (click)="root.setFindOptions({ wholeWord: !find.wholeWord })">|ab|</button>
          <button type="button" class="n-ed-rich-btn" [title]="text.previousMatch" [attr.aria-label]="text.previousMatch" (click)="root.stepFindMatch(-1)">↑</button>
          <button type="button" class="n-ed-rich-btn" [title]="text.nextMatch" [attr.aria-label]="text.nextMatch" (click)="root.stepFindMatch(1)">↓</button>
          @if (root.readOnly()) {
            <button type="button" class="n-ed-ai-close" (click)="root.closeFindBar()" [attr.aria-label]="text.closeFind">✕</button>
          }
        </div>

        @if (!root.readOnly()) {
          <div class="n-ed-find-row">
            <input
              #replacement
              type="text"
              class="n-ed-find-input"
              [placeholder]="text.replaceWith"
              [attr.aria-label]="text.replaceWith"
              [value]="find.replacement"
              (input)="root.setFindReplacement(replacement.value)"
              (keydown.enter)="$event.preventDefault(); root.replaceCurrentMatch()"
            />
            <button type="button" class="n-ed-rich-btn" (click)="root.replaceCurrentMatch()">{{ text.replace }}</button>
            <button type="button" class="n-ed-rich-btn" (click)="root.replaceAllMatches()">{{ text.replaceAll }}</button>
            <button type="button" class="n-ed-ai-close" (click)="root.closeFindBar()" [attr.aria-label]="text.closeFind">✕</button>
          </div>
        }
      </div>
    }
  `,
})
export class NEditorFindBar {
  protected readonly root = inject(NEditorRoot);
  private readonly query = viewChild<ElementRef<HTMLInputElement>>('query');

  constructor() {
    effect(() => {
      const field = this.query()?.nativeElement;
      if (!field) return;
      untracked(() => {
        field.focus();
        field.select();
      });
    });
  }
}
