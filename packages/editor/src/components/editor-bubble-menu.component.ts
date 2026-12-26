import {
  ChangeDetectionStrategy,
  Component,
  effect,
  type ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { type EditorAction, runEditorAction } from './editor-actions.js';
import { NEditorRoot } from './editor-root.component.js';
import { NEditorToolbarKeys } from './toolbar-keys.directive.js';

/** Formatting bar over the selected text, and the field that edits its link. */
@Component({
  selector: 'n-editor-bubble-menu',
  standalone: true,
  imports: [NEditorToolbarKeys],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let text = root.messages;
    @if (root.linkState().open) {
      <form
        class="n-ed-bubble n-ed-link"
        [style.top.px]="root.linkState().top"
        [style.left.px]="root.linkState().left"
        [attr.aria-label]="text.link"
        (submit)="saveLink($event)"
        (keydown.escape)="$event.preventDefault(); root.closeLinkEditor()"
      >
        <input
          #address
          type="text"
          inputmode="url"
          autocomplete="off"
          spellcheck="false"
          class="n-ed-find-input"
          [placeholder]="text.linkPlaceholder"
          [value]="root.linkState().href"
          [attr.aria-label]="text.linkAddress"
          [attr.aria-invalid]="invalid() ? true : null"
          [attr.aria-describedby]="invalid() ? root.uid + '-link-error' : null"
          (input)="invalid.set(false)"
        />
        <button type="submit" class="n-ed-bubble-btn">{{ text.applyLink }}</button>
        @if (root.linkState().href; as href) {
          <button
            type="button"
            class="n-ed-bubble-btn"
            [title]="text.openLink"
            [attr.aria-label]="text.openLink"
            (click)="root.openUrl(href)"
          >↗</button>
          <button
            type="button"
            class="n-ed-bubble-btn"
            [title]="text.removeLink"
            [attr.aria-label]="text.removeLink"
            (click)="root.removeLink()"
          >✕</button>
        }
        @if (invalid()) {
          <p class="n-ed-link-error" role="alert" [id]="root.uid + '-link-error'">{{ text.invalidLink }}</p>
        }
      </form>
    } @else if (root.bubbleState().open) {
      <div
        class="n-ed-bubble"
        role="toolbar"
        nEdToolbarKeys
        [attr.aria-label]="text.selectionToolbar"
        [style.top.px]="root.bubbleState().top"
        [style.left.px]="root.bubbleState().left"
      >
        @if (root.hasAi()) {
          <button type="button" class="n-ed-bubble-btn n-ed-bubble-btn--ai" (mousedown)="$event.preventDefault()" (click)="root.openAiPanel()">✦ {{ text.askAi }}</button>
        }
        <button type="button" class="n-ed-bubble-btn" [title]="text.addComment + ' (Ctrl+Alt+M)'" [attr.aria-label]="text.addComment" (mousedown)="$event.preventDefault()" (click)="root.openCommentComposer()">💬</button>
        <span class="n-ed-bubble-sep" aria-hidden="true"></span>
        @for (item of marks; track item.action) {
          <button
            type="button"
            class="n-ed-bubble-btn"
            [class.is-active]="root.isActive(item.mark, item.attrs)"
            [style]="item.style ?? ''"
            [title]="item.label"
            [attr.aria-label]="item.label"
            [attr.aria-pressed]="root.isActive(item.mark, item.attrs)"
            (mousedown)="$event.preventDefault()"
            (click)="run(item.action)"
          >{{ item.text }}</button>
        }
      </div>
    }
  `,
})
export class NEditorBubbleMenu {
  protected readonly root = inject(NEditorRoot);
  private readonly address = viewChild<ElementRef<HTMLInputElement>>('address');
  protected readonly invalid = signal(false);

  protected readonly marks: readonly {
    action: EditorAction | 'link';
    mark: string;
    text: string;
    label: string;
    style?: string;
    attrs?: Record<string, unknown>;
  }[] = [
    { action: 'bold', mark: 'bold', text: 'B', label: this.root.messages.bold, style: 'font-weight: 800' },
    { action: 'italic', mark: 'italic', text: 'I', label: this.root.messages.italic, style: 'font-style: italic' },
    { action: 'underline', mark: 'underline', text: 'U', label: this.root.messages.underline, style: 'text-decoration: underline' },
    { action: 'strike', mark: 'strike', text: 'S', label: this.root.messages.strike, style: 'text-decoration: line-through' },
    { action: 'code', mark: 'code', text: '</>', label: this.root.messages.inlineCode },
    { action: 'highlight', mark: 'highlight', text: 'HL', label: this.root.messages.highlight },
    { action: 'link', mark: 'link', text: '🔗\uFE0E', label: this.root.messages.link },
    { action: 'h2', mark: 'heading', attrs: { level: 2 }, text: 'H2', label: this.root.messages.heading(2) },
    { action: 'callout', mark: 'callout', text: 'ℹ\uFE0E', label: this.root.messages.callout },
  ];

  constructor() {
    effect(() => {
      const field = this.address()?.nativeElement;
      if (!field) return;
      this.invalid.set(false);
      field.focus();
      field.select();
    });
  }

  protected saveLink(event: Event): void {
    event.preventDefault();
    const field = this.address()?.nativeElement;
    if (!field) return;
    if (!this.root.applyLink(field.value)) {
      this.invalid.set(true);
      field.focus();
    }
  }

  protected run(action: EditorAction | 'link'): void {
    const editor = this.root.editor();
    if (!editor || !this.root.canEdit()) return;
    if (action === 'link') this.root.openLinkEditor();
    else runEditorAction(editor, action);
  }
}
