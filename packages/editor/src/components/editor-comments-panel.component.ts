import {
  ChangeDetectionStrategy,
  Component,
  effect,
  type ElementRef,
  inject,
  LOCALE_ID,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Sidebar with the comments of the document: new ones on the selected text,
 * replies, and a way to go to the text of each one.
 */
@Component({
  selector: 'n-editor-comments-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'n-ed-comments',
    role: 'complementary',
    '[attr.aria-label]': 'root.messages.comments',
    '[attr.hidden]': '!root.showComments() ? "" : null',
  },
  template: `
    @let text = root.messages;
    <div class="n-ed-comments-head">
      <span>{{ text.comments }}</span>
      <span class="n-ed-outline-count">{{ root.openCommentsCount() }}</span>
    </div>

    @if (root.commentComposerOpen()) {
      <form class="n-ed-comment-composer" (submit)="submitNew($event)" (keydown)="onFormKey($event)">
        <div class="n-ed-comment-quote">“{{ root.commentDraftQuote() }}”</div>
        <textarea
          #draft
          rows="2"
          class="n-ed-comment-input"
          [attr.aria-label]="text.commentText"
          [placeholder]="text.addComment"
          [value]="draftText()"
          (input)="draftText.set(draft.value)"
        ></textarea>
        <div class="n-ed-comment-actions">
          <button type="submit" class="n-ed-ai-commit">{{ text.comment }}</button>
          <button type="button" class="n-ed-ai-secondary" (click)="cancelNew()">{{ text.cancel }}</button>
        </div>
      </form>
    }

    @if (root.comments().length === 0) {
      <p class="n-ed-outline-empty">{{ text.commentsEmpty }}</p>
    } @else {
      <div class="n-ed-comment-list">
        @for (thread of root.comments(); track thread.id) {
          <article
            class="n-ed-comment-card"
            [class.is-resolved]="thread.resolved"
            [class.is-active]="thread.id === root.activeCommentId()"
            [attr.aria-label]="text.commentText + ': ' + thread.author"
          >
            <div class="n-ed-comment-top">
              <span class="n-ed-comment-author">
                <span class="n-ed-peer-avatar n-ed-peer-avatar--accent" aria-hidden="true">{{ thread.avatar }}</span>
                <span class="n-ed-comment-who">
                  <strong>{{ thread.author }}</strong>
                  @if (formatDate(thread.createdAt); as date) {
                    <time [attr.datetime]="thread.createdAt">{{ date }}</time>
                  }
                </span>
              </span>
              <div class="n-ed-comment-btns">
                <button type="button" class="n-ed-rich-btn" (click)="root.toggleResolveComment(thread.id)">
                  {{ thread.resolved ? text.reopen : text.resolve }}
                </button>
                <button type="button" class="n-ed-ai-close" (click)="root.deleteComment(thread.id)" [title]="text.deleteComment" [attr.aria-label]="text.deleteComment">✕</button>
              </div>
            </div>

            <button type="button" class="n-ed-comment-quote n-ed-comment-quote-btn" [title]="text.jumpToComment" (click)="root.jumpToComment(thread.id)">“{{ thread.quote }}”</button>
            <p class="n-ed-comment-body">{{ thread.text }}</p>

            @for (reply of thread.replies; track reply.id) {
              <div class="n-ed-comment-reply"><strong>{{ reply.author }}:</strong> {{ reply.text }}</div>
            }

            @if (replyingTo() === thread.id) {
              <form class="n-ed-comment-reply-form" (submit)="submitReply($event, thread.id)" (keydown.escape)="replyingTo.set(null)">
                <input
                  #reply
                  type="text"
                  class="n-ed-find-input"
                  [placeholder]="text.replyText"
                  [attr.aria-label]="text.replyText"
                  [value]="replyText()"
                  (input)="replyText.set(reply.value)"
                />
                <button type="submit" class="n-ed-rich-btn">{{ text.send }}</button>
              </form>
            } @else {
              <button type="button" class="n-ed-comment-reply-trigger" (click)="openReply(thread.id)">{{ text.reply }}</button>
            }
          </article>
        }
      </div>
    }
  `,
})
export class NEditorCommentsPanel {
  protected readonly root = inject(NEditorRoot);
  private readonly dateFormat = new Intl.DateTimeFormat(inject(LOCALE_ID), {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  private readonly draft = viewChild<ElementRef<HTMLTextAreaElement>>('draft');
  private readonly reply = viewChild<ElementRef<HTMLInputElement>>('reply');
  protected readonly draftText = signal('');
  protected readonly replyingTo = signal<string | null>(null);
  protected readonly replyText = signal('');

  constructor() {
    for (const field of [this.draft, this.reply]) {
      effect(() => {
        const element = field()?.nativeElement;
        if (element) untracked(() => element.focus());
      });
    }
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : this.dateFormat.format(date);
  }

  protected onFormKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.cancelNew();
    } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      this.submitNew(event);
    }
  }

  protected cancelNew(): void {
    this.draftText.set('');
    this.root.cancelCommentComposer();
    this.root.editor()?.commands.focus();
  }

  protected submitNew(event: Event): void {
    event.preventDefault();
    const text = this.draftText().trim();
    if (!text) return;
    this.root.submitComment(text);
    this.draftText.set('');
  }

  protected openReply(threadId: string): void {
    this.replyingTo.set(threadId);
    this.replyText.set('');
  }

  protected submitReply(event: Event, threadId: string): void {
    event.preventDefault();
    const text = this.replyText().trim();
    if (!text) return;
    this.root.replyToComment(threadId, text);
    this.replyText.set('');
    this.replyingTo.set(null);
  }
}
