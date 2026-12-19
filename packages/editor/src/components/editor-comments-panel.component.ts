import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Collapsible right-hand inline Comments & Threads sidebar (`<n-editor-comments-panel>`).
 * Supports adding comments on selected passages, threaded replies, resolving/reopening,
 * and clicking any quote to jump directly to the annotated passage.
 */
@Component({
  selector: 'n-editor-comments-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'n-ed-comments',
    '[attr.hidden]': '!root.showComments() ? "" : null',
  },
  template: `
    <div class="n-ed-comments-head">
      <span>COMMENTS</span>
      <span class="n-ed-outline-count">{{ root.openCommentsCount() }}</span>
    </div>

    @if (root.commentComposerOpen()) {
      <form class="n-ed-comment-composer" (submit)="submitNew($event)">
        <div class="n-ed-comment-quote">“{{ root.commentDraftQuote() }}”</div>
        <textarea
          rows="2"
          class="n-ed-comment-input"
          placeholder="Add an inline comment…"
          [value]="draftText()"
          (input)="onDraftInput($event)"
        ></textarea>
        <div class="n-ed-comment-actions">
          <button type="submit" class="n-ed-ai-commit">Comment</button>
          <button type="button" class="n-ed-ai-secondary" (click)="root.cancelCommentComposer()">Cancel</button>
        </div>
      </form>
    }

    @if (root.comments().length === 0) {
      <p class="n-ed-outline-empty">Select any text and click 💬 Comment in the Bubble Menu to start a thread.</p>
    } @else {
      <div class="n-ed-comment-list">
        @for (thread of root.comments(); track thread.id) {
          <article class="n-ed-comment-card" [class.is-resolved]="thread.resolved">
            <div class="n-ed-comment-top">
              <span class="n-ed-comment-author">
                <span class="n-ed-peer-avatar" style="background:var(--ne-accent);">{{ thread.avatar }}</span>
                <strong>{{ thread.author }}</strong>
              </span>
              <div class="n-ed-comment-btns">
                <button
                  type="button"
                  class="n-ed-rich-btn"
                  (click)="root.toggleResolveComment(thread.id)"
                >
                  {{ thread.resolved ? 'Reopen' : 'Resolve' }}
                </button>
                <button
                  type="button"
                  class="n-ed-ai-close"
                  (click)="root.deleteComment(thread.id)"
                  aria-label="Delete comment"
                >
                  ✕
                </button>
              </div>
            </div>

            <button
              type="button"
              class="n-ed-comment-quote n-ed-comment-quote-btn"
              title="Jump to annotated text"
              (click)="root.jumpToComment(thread.id)"
            >
              “{{ thread.quote }}”
            </button>
            <p class="n-ed-comment-body">{{ thread.text }}</p>

            @for (reply of thread.replies; track reply.id) {
              <div class="n-ed-comment-reply">
                <strong>{{ reply.author }}:</strong> {{ reply.text }}
              </div>
            }

            @if (replyingTo() === thread.id) {
              <form class="n-ed-comment-reply-form" (submit)="submitReply($event, thread.id)">
                <input
                  type="text"
                  class="n-ed-find-input"
                  placeholder="Write a reply…"
                  [value]="replyText()"
                  (input)="onReplyInput($event)"
                />
                <button type="submit" class="n-ed-rich-btn">Send</button>
              </form>
            } @else {
              <button
                type="button"
                class="n-ed-comment-reply-trigger"
                (click)="openReply(thread.id)"
              >
                Reply…
              </button>
            }
          </article>
        }
      </div>
    }
  `,
})
export class NEditorCommentsPanel {
  protected readonly root = inject(NEditorRoot);
  protected readonly draftText = signal('');
  protected readonly replyingTo = signal<string | null>(null);
  protected readonly replyText = signal('');

  protected onDraftInput(event: Event): void {
    this.draftText.set((event.target as HTMLTextAreaElement | null)?.value ?? '');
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

  protected onReplyInput(event: Event): void {
    this.replyText.set((event.target as HTMLInputElement | null)?.value ?? '');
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
