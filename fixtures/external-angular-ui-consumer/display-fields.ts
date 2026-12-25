import { Component, signal } from '@angular/core';
import {
  NAIPipeline,
  NAIPipelineStep,
  NAppBar,
  NAvatar,
  NAvatarGroup,
  NBadge,
  NBadgeDirective,
  NBarChart,
  NBottomNav,
  NBottomNavItem,
  NCard,
  NCardContent,
  NCardDescription,
  NCardFooter,
  NCardHeader,
  NCardIcon,
  NCardMeta,
  NCardRow,
  NCardRowAvatar,
  NCardRowBody,
  NCardRowSubtitle,
  NCardRowTitle,
  NCardRowTrailing,
  NCardTitle,
  NChat,
  NChatMessage,
  NCommandBar,
  NDataCard,
  NDataView,
  NDivider,
  NDonutChart,
  NEmptyState,
  NFloatLabel,
  NFluid,
  NGlowCard,
  NGradientRing,
  NGridItem,
  NIcon,
  NIconField,
  NIftaLabel,
  NInputGroup,
  NInputGroupAddon,
  NInputIcon,
  NJobCard,
  NLabel,
  NMediaPreview,
  NMeterGroup,
  NMetricCard,
  NOrderList,
  NOrderListItemTemplate,
  NPageHeader,
  NProgress,
  NProgressRing,
  NScrollArea,
  NShell,
  NSidebar,
  NSidebarItem,
  NSidebarSection,
  NSkeleton,
  NSparkline,
  NSpinner,
  NStatCard,
  NStatusDot,
  NStreamingText,
  NTag,
  NToolbar,
  NTreeTable,
  NTreeTableCellTemplate,
  type NAIMessage,
} from '@neuralangular/angular-ui';

/** Components without behavior: they must render on the server and hydrate. */
@Component({
  selector: 'app-display-fields',
  imports: [
    NAIPipeline,
    NAIPipelineStep,
    NAppBar,
    NAvatar,
    NAvatarGroup,
    NBadge,
    NBadgeDirective,
    NBarChart,
    NBottomNav,
    NBottomNavItem,
    NCard,
    NCardContent,
    NCardDescription,
    NCardFooter,
    NCardHeader,
    NCardIcon,
    NCardMeta,
    NCardRow,
    NCardRowAvatar,
    NCardRowBody,
    NCardRowSubtitle,
    NCardRowTitle,
    NCardRowTrailing,
    NCardTitle,
    NChat,
    NChatMessage,
    NCommandBar,
    NDataCard,
    NDataView,
    NDivider,
    NDonutChart,
    NEmptyState,
    NFloatLabel,
    NFluid,
    NGlowCard,
    NGradientRing,
    NGridItem,
    NIcon,
    NIconField,
    NIftaLabel,
    NInputGroup,
    NInputGroupAddon,
    NInputIcon,
    NJobCard,
    NLabel,
    NMediaPreview,
    NMeterGroup,
    NMetricCard,
    NOrderList,
    NOrderListItemTemplate,
    NPageHeader,
    NProgress,
    NProgressRing,
    NScrollArea,
    NShell,
    NSidebar,
    NSidebarItem,
    NSidebarSection,
    NSkeleton,
    NSparkline,
    NSpinner,
    NStatCard,
    NStatusDot,
    NStreamingText,
    NTag,
    NToolbar,
    NTreeTable,
    NTreeTableCellTemplate,
  ],
  template: `
    <section aria-label="Display">
      <n-shell>
        <n-sidebar ariaLabel="Display menu">
          <n-sidebar-section label="Section">
            <n-sidebar-item label="Display entry" />
          </n-sidebar-section>
        </n-sidebar>
        <n-page-header title="Page header" description="About the page" />
      </n-shell>
      <n-card>
        <n-card-header>
          <n-card-icon><n-icon name="zap" /></n-card-icon>
          <n-card-title>Card title</n-card-title>
          <n-card-description>Card description</n-card-description>
          <n-card-meta>Card meta</n-card-meta>
        </n-card-header>
        <n-card-content>
          <n-card-row>
            <n-card-row-avatar>A</n-card-row-avatar>
            <n-card-row-body>
              <n-card-row-title>Row title</n-card-row-title>
              <n-card-row-subtitle>Row subtitle</n-card-row-subtitle>
            </n-card-row-body>
            <n-card-row-trailing>Row trailing</n-card-row-trailing>
          </n-card-row>
        </n-card-content>
        <n-card-footer>Card footer</n-card-footer>
      </n-card>
      <n-glow-card>Glow card</n-glow-card>
      <n-gradient-ring />
      <n-data-card title="Data card" [items]="[{ label: 'Region', value: 'EU' }]" />
      <n-metric-card title="Metric card" [value]="42" />
      <n-stat-card label="Stat card" [value]="7" [sparkline]="[1, 3, 2]" />
      <n-job-card title="Job card" [progress]="40" />
      <n-empty-state title="Empty state" />
      <n-avatar-group><n-avatar name="Ada Byron" /></n-avatar-group>
      <n-badge>Badge</n-badge>
      <span [nBadge]="3">Inbox badge</span>
      <n-tag value="Tag" />
      <n-status-dot label="Online" />
      <n-divider>Divider</n-divider>
      <n-skeleton />
      <n-spinner label="Loading data" />
      <n-progress ariaLabel="Build progress" [value]="30" />
      <n-progress-ring [value]="60" />
      <n-meter-group [max]="200" [value]="[{ label: 'Images', value: 50 }]" />
      <n-bar-chart [data]="[1, 2, 3]" />
      <n-donut-chart
        centerValue="80%"
        [segments]="[{ label: 'Used', value: 80, color: '#4285f4' }]"
      />
      <n-sparkline [points]="[1, 4, 2]" />
      <n-chat [messages]="messages" />
      <n-chat-message role="assistant" content="Single message" />
      <n-streaming-text text="Streamed answer" />
      <n-ai-pipeline>
        <n-ai-pipeline-step title="Pipeline step" status="success" />
      </n-ai-pipeline>
      <n-media-preview />
      <n-toolbar>Toolbar</n-toolbar>
      <n-command-bar>Command bar</n-command-bar>
      <n-app-bar title="Inbox" [headingLevel]="3" showBack (back)="screen.set('back')">
        <button type="button" nAppBarEnd style="width: 80px">Compose</button>
      </n-app-bar>
      <output aria-label="Screen">{{ screen() }}</output>
      <n-bottom-nav ariaLabel="Screens">
        <n-bottom-nav-item
          icon="inbox"
          label="Inbox"
          [badge]="3"
          [active]="screen() === 'inbox'"
          (itemClick)="screen.set('inbox')"
        />
        <n-bottom-nav-item
          icon="user"
          label="Profile"
          href="/profile"
          [badge]="0"
          [active]="screen() === 'profile'"
          (itemClick)="$event.preventDefault(); screen.set('profile')"
        />
        <n-bottom-nav-item icon="settings" label="Preferences" disabled />
      </n-bottom-nav>
      <n-scroll-area ariaLabel="Scroll area" height="40px">Scrolled</n-scroll-area>
      <n-fluid>
        <n-label forId="amount">Amount</n-label>
        <n-input-group>
          <n-input-group-addon>€</n-input-group-addon>
          <input id="amount" />
        </n-input-group>
        <n-icon-field>
          <n-icon nInputIcon name="search" />
          <input aria-label="Icon field" />
        </n-icon-field>
        <n-float-label>
          <input id="floating" placeholder=" " />
          <label for="floating">Float label</label>
        </n-float-label>
        <n-ifta-label>
          <label for="ifta">Ifta label</label>
          <input id="ifta" />
        </n-ifta-label>
      </n-fluid>
      <n-data-view [data]="[{ name: 'Grid item' }]">
        <ng-template nGridItem let-item>{{ item.name }}</ng-template>
      </n-data-view>
      <n-order-list header="Templated list" [value]="[{ id: 'x', label: 'x' }]">
        <ng-template nOrderListItem let-item>Item {{ item.label }}</ng-template>
      </n-order-list>
      <n-tree-table
        [columns]="[{ field: 'name', header: 'Name' }]"
        [value]="[{ key: '1', data: { name: 'Folder' } }]"
      >
        <ng-template nTreeTableCell="name" let-value>
          Cell {{ value }}
        </ng-template>
      </n-tree-table>
    </section>
  `,
})
export class DisplayFields {
  readonly screen = signal('inbox');
  readonly messages: NAIMessage[] = [
    {
      id: '1',
      role: 'assistant',
      content: 'Chat message',
      timestamp: new Date(2026, 0, 5, 10, 24),
    },
  ];
}
