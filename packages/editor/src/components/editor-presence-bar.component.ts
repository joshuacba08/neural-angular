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
      <span class="n-ed-presence-status" [attr.data-status]="root.collabStatus()">
        <span class="n-ed-presence-dot" aria-hidden="true"></span>
        {{
          root.collabStatus() === 'synced'
            ? 'Live Sync'
            : root.collabStatus() === 'connecting'
              ? 'Connecting…'
              : 'Local'
        }}
      </span>

      <div class="n-ed-peer-stack" aria-label="Active collaborators">
        @for (peer of root.peers(); track peer.id) {
          <span
            class="n-ed-peer-avatar"
            [style.background]="peer.color"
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
        (click)="root.showComments.set(!root.showComments())"
      >
        💬 Comments
        @if (root.openCommentsCount() > 0) {
          <span class="n-ed-presence-badge">{{ root.openCommentsCount() }}</span>
        }
      </button>
      <button type="button" class="n-ed-presence-btn" (click)="root.exportMarkdown()" title="Download .md">
        .MD
      </button>
      <button type="button" class="n-ed-presence-btn" (click)="root.exportHtml()" title="Download standalone .html">
        .HTML
      </button>
      <button type="button" class="n-ed-presence-btn" (click)="root.printPdf()" title="Print / Save as PDF">
        PDF
      </button>
    </div>
  `,
})
export class NEditorPresenceBar {
  protected readonly root = inject(NEditorRoot);
}
