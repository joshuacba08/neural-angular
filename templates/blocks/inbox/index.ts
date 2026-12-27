import { Component, input, output, inject, OnChanges } from '@angular/core';
import {
  NAvatar,
  NBadge,
  NButton,
  NCard,
  NEmptyState,
  NTabItem,
  NTabPanel,
  NTabs,
} from '@neuralangular/angular-ui';
import { InboxStore, type Notice } from './inbox.reducer';
export * from './inbox.reducer';

@Component({
  selector: 'n-activity-inbox',
  imports: [
    NAvatar,
    NBadge,
    NButton,
    NCard,
    NEmptyState,
    NTabItem,
    NTabPanel,
    NTabs,
  ],
  providers: [InboxStore],
  templateUrl: './inbox.html',
  styleUrl: '../shared/workspace.css',
})
export class ActivityInbox implements OnChanges {
  readonly notices = input.required<readonly Notice[]>();
  readonly changed = output<readonly Notice[]>();
  readonly store = inject(InboxStore);
  ngOnChanges() {
    this.store.replace(this.notices());
  }
  apply(action: Parameters<InboxStore['dispatch']>[0]) {
    this.store.dispatch(action);
    this.changed.emit(this.store.items());
  }
}
