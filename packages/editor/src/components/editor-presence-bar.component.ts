import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NEditorRoot } from './editor-root.component.js';

/**
 * Compact collaboration, presence, comments, and export bar (`<n-editor-presence-bar>`).
 * Displays live connected peers from `NEditorCollabAdapter` (BroadcastChannel or Yjs),
 * open inline comment count, and 1-click `.md` / `.html` / PDF export actions.
 */
@Component({
  selector: 'n-editor-presence-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'n-ed-presence',
  },
  template: `
    <div class="n-ed-presence-left">
      <span class="n-ed-presence-status" role="status" [attr.data-status]="root.collabStatus()">
        <span class="n-ed-presence-dot" aria-hidden="true"></span>
        {{
          root.collabStatus() === 'synced'
            ? root.messages.synced
            : root.collabStatus() === 'connecting'
              ? root.messages.connecting
              : root.messages.offline
        }}
      </span>

      <div class="n-ed-peer-stack" role="group" [attr.aria-label]="root.messages.collaborators">
        @for (peer of root.peers(); track peer.id) {
          <span
            class="n-ed-peer-avatar"
            role="img"
            [attr.aria-label]="peer.name"
            [style.--ne-peer-color]="peer.color"
            [title]="peer.name + (peer.cursorLabel ? ' · ' + peer.cursorLabel : '')"
          >
            {{ peer.avatar }}
          </span>
        }
      </div>
    </div>

    <div class="n-ed-presence-right">
      <button
        type="button"
        class="n-ed-presence-btn"
        [class.is-active]="root.showComments()"
        [attr.aria-expanded]="root.showComments()"
        (click)="root.showComments.set(!root.showComments())"
      >
        <span aria-hidden="true">💬</span> {{ root.messages.comments }}
        @if (root.openCommentsCount() > 0) {
          <span class="n-ed-presence-badge">{{ root.openCommentsCount() }}</span>
        }
      </button>
      <button type="button" class="n-ed-presence-btn" (click)="root.exportMarkdown()" [title]="root.messages.downloadMarkdown" [attr.aria-label]="root.messages.downloadMarkdown">
        .MD
      </button>
      <button type="button" class="n-ed-presence-btn" (click)="root.exportHtml()" [title]="root.messages.downloadHtml" [attr.aria-label]="root.messages.downloadHtml">
        .HTML
      </button>
      <button type="button" class="n-ed-presence-btn" (click)="root.printPdf()" [title]="root.messages.printPdf" [attr.aria-label]="root.messages.printPdf">
        PDF
      </button>
    </div>
  `,
})
export class NEditorPresenceBar {
  protected readonly root = inject(NEditorRoot);
}
