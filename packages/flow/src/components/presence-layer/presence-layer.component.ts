import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NFlowStore } from '../../store/flow.store.js';

/** Displays remote collaborators’ cursors on the local canvas. */
@Component({
  selector: 'n-flow-presence-layer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'nf-presence-layer',
    'aria-hidden': 'true',
  },
  template: `
    @for (peer of store.remotePeerList(); track peer.peerId) {
      @if (peer.cursor; as pos) {
        <div
          class="nf-peer-cursor"
          [style.transform]="'translate3d(' + pos.x + 'px, ' + pos.y + 'px, 0)'"
          [style.--nf-peer-color]="peer.color"
        >
          <svg
            class="nf-peer-cursor__pointer"
            width="16"
            height="18"
            viewBox="0 0 16 18"
            fill="none"
          >
            <path
              d="M1.5 1.5L14 8.2L8.4 9.9L5.8 15.8L1.5 1.5Z"
              [attr.fill]="peer.color"
              stroke="#070812"
              stroke-width="1.4"
              stroke-linejoin="round"
            />
          </svg>
          <span class="nf-peer-cursor__label" [style.background]="peer.color">
            {{ peer.name }}
          </span>
        </div>
      }
    }
  `,
})
export class NFlowPresenceLayerComponent {
  protected readonly store = inject(NFlowStore);
}
