import { Component, input, output } from '@angular/core';
import {
  NBadge,
  NBreadcrumb,
  NButton,
  NCard,
  NIcon,
  NTabItem,
  NTabs,
  type NBreadcrumbItem,
} from '@neuralangular/angular-ui';
import {
  PageHeaderController,
  type HeaderMeta,
  type HeaderTab,
} from './page-header.controller';
export * from './page-header.controller';

@Component({
  selector: 'n-workspace-page-header',
  imports: [NBadge, NBreadcrumb, NButton, NCard, NIcon, NTabItem, NTabs],
  styleUrl: '../shared/workspace.css',
  styles: `
    n-breadcrumb {
      display: block;
      margin-bottom: 10px;
    }
    header {
      margin: 0;
      padding: 0;
      border: 0;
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
    n-tabs {
      margin-top: 14px;
    }
  `,
  templateUrl: './page-header.html',
})
export class WorkspacePageHeader {
  readonly breadcrumb = input<readonly NBreadcrumbItem[]>([]);
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly status = input('');
  readonly meta = input<readonly HeaderMeta[]>([]);
  readonly tabs = input<readonly HeaderTab[]>([]);
  readonly tabChanged = output<HeaderTab>();
  readonly actionTriggered = output<'share' | 'export' | 'publish'>();

  readonly controller = new PageHeaderController(this.tabs);

  chooseTab(id: string) {
    this.controller.selectTab(id);
    const tab = this.controller.activeTab();
    if (tab) this.tabChanged.emit(tab);
  }
}
