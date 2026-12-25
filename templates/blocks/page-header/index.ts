import { Component, input, output } from '@angular/core';
import { NBadge, NButton, NCard, NIcon } from '@neuralangular/angular-ui';
import {
  PageHeaderController,
  type HeaderMeta,
  type HeaderTab,
} from './page-header.controller';
export * from './page-header.controller';

@Component({
  selector: 'n-workspace-page-header',
  imports: [NBadge, NButton, NCard, NIcon],
  styleUrl: '../shared/workspace.css',
  styles: `
    .crumbs {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--n-text-2);
      margin-bottom: 10px;
    }
    .title-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .meta-row {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid var(--n-border-1);
    }
    .meta-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12.5px;
      color: var(--n-text-2);
    }
    .meta-item strong {
      font-size: 12.5px;
      color: var(--n-text-1);
    }
    .tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px solid var(--n-border-1);
    }
  `,
  templateUrl: './page-header.html',
})
export class WorkspacePageHeader {
  readonly breadcrumb = input<readonly string[]>(['Workspaces', 'Core']);
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly status = input('Active');
  readonly meta = input<readonly HeaderMeta[]>([]);
  readonly tabs = input<readonly HeaderTab[]>([]);
  readonly tabChanged = output<HeaderTab>();
  readonly actionTriggered = output<'share' | 'export' | 'publish'>();

  readonly controller = new PageHeaderController(this.tabs);

  chooseTab(tab: HeaderTab) {
    this.controller.selectTab(tab.id);
    this.tabChanged.emit(tab);
  }
}
