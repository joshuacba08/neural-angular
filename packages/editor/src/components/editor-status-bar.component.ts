import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Typora-style bottom status bar showing live word count, reading time,
 * Outline toggle, Focus Mode, Typewriter Mode, reading width cycle, Find & Replace,
 * and instant WYSIWYG ↔ Markdown Source switch.
 */
@Component({
  selector: 'n-editor-status-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'n-ed-status',
  },
  template: `
    @let text = root.messages;
    <div class="n-ed-status-left" role="group" [attr.aria-label]="text.statusBar">
      <button type="button" class="n-ed-status-btn n-ed-status-btn--outline" [class.is-active]="root.showOutline()" [attr.aria-pressed]="root.showOutline()" (click)="root.showOutline.set(!root.showOutline())">{{ text.toggleOutline }}</button>
      <button type="button" class="n-ed-status-btn" [class.is-active]="root.focusMode()" [attr.aria-pressed]="root.focusMode()" [title]="text.focusModeHint + ' (Ctrl+Shift+F)'" (click)="root.focusMode.set(!root.focusMode())">{{ text.focusMode }}</button>
      <button type="button" class="n-ed-status-btn" [class.is-active]="root.typewriterMode()" [attr.aria-pressed]="root.typewriterMode()" [title]="text.typewriterModeHint" (click)="root.typewriterMode.set(!root.typewriterMode())">{{ text.typewriterMode }}</button>
      <button type="button" class="n-ed-status-btn" [title]="text.widthHint" (click)="root.cycleContentWidth()">{{ text.width(root.contentWidth()) }}</button>
      <button type="button" class="n-ed-status-btn" [class.is-active]="root.findState().open" [attr.aria-pressed]="root.findState().open" [attr.aria-disabled]="root.sourceMode() ? true : null" [title]="text.findBar + ' (Ctrl+Shift+H)'" (click)="root.toggleFindBar()">{{ text.findButton }}</button>
      <button type="button" class="n-ed-status-btn" [class.is-active]="root.sourceMode()" [title]="text.sourceHint + ' (Ctrl+Shift+M)'" (click)="root.toggleSourceMode()">{{ root.sourceMode() ? text.formatted : text.source }}</button>
    </div>

    <div class="n-ed-status-right">
      <span>{{ text.words(root.stats().words) }}</span>
      <span aria-hidden="true">·</span>
      <span>{{ text.characters(root.stats().characters) }}</span>
      <span aria-hidden="true">·</span>
      <span>{{ text.readingTime(root.stats().readingTimeMinutes) }}</span>
    </div>
  `,
})
export class NEditorStatusBar {
  protected readonly root = inject(NEditorRoot);
}
