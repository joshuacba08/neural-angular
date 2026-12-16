import { Component, inject } from '@angular/core';
import {
  NAvatar,
  NDataCard,
  NBarChart,
  NDonutChart,
  NSparkline,
  NBadge,
  NButton,
  NCard,
  NCardContent,
  NCardDescription,
  NCardFooter,
  NCardHeader,
  NCardTitle,
  NIcon,
  NInput,
  NMetricCard,
  NPageHeader,
  NProgress,
  NSelect,
  NShell,
  NSidebar,
  NSidebarItem,
  NSidebarSection,
  NStatCard,
  NStatusDot,
  NTable,
  NTabItem,
  NTabs,
  NTextarea,
  NToolbar,
  NeuralThemeService,
  NGlowCard,
  NGradientRing,
  NPopoverDirective,
  NTooltipDirective,
  NSpeedDial,
  NSpeedDialItem,
  NBreadcrumb,
  type NBreadcrumbItem,
  type NSelectOption,
  type NTableColumn,
  type NeuralThemeName,
  type NDonutSegment,
} from '@neural/angular-ui';

import { DataDisplayDemo } from './demos/data-display-demo/data-display-demo';
import { FlowDemo } from './demos/flow-demo/flow-demo';
import { StepperDemo } from './demos/stepper-demo/stepper-demo';
import { VramHistoryDemo } from './demos/vram-history-demo/vram-history-demo';

@Component({
  imports: [
    DataDisplayDemo,
    FlowDemo,
    StepperDemo,
    VramHistoryDemo,
    NAvatar,
    NBadge,
    NButton,
    NCard,
    NCardContent,
    NCardDescription,
    NCardFooter,
    NCardHeader,
    NCardTitle,
    NIcon,
    NInput,
    NMetricCard,
    NPageHeader,
    NProgress,
    NSelect,
    NShell,
    NSidebar,
    NSidebarItem,
    NSidebarSection,
    NStatCard,
    NStatusDot,
    NTable,
    NTabItem,
    NTabs,
    NTextarea,
    NToolbar,
    NDataCard,
    NBarChart,
    NDonutChart,
    NSparkline,
    NGlowCard,
    NGradientRing,
    NPopoverDirective,
    NTooltipDirective,
    NSpeedDial,
    NSpeedDialItem,
    NBreadcrumb,
  ],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly themeService = inject(NeuralThemeService);

  readonly theme = this.themeService.theme;
  readonly themeOptions: NeuralThemeName[] = ['dark', 'light', 'system'];
  readonly modelOptions: NSelectOption[] = [
    { label: 'Neural Enhance', value: 'enhance' },
    { label: 'Real-ESRGAN', value: 'real-esrgan' },
    { label: 'Vision Preview', value: 'vision-preview' },
  ];
  readonly jobColumns: NTableColumn[] = [
    { key: 'name', label: 'Job' },
    { key: 'model', label: 'Model' },
    { key: 'status', label: 'Status' },
    { key: 'progress', label: 'Progress', align: 'end' },
  ];
  readonly jobs = [
    {
      name: 'city-night.mp4',
      model: 'Real-ESRGAN',
      status: 'Running',
      progress: '68%',
    },
    {
      name: 'portrait.mov',
      model: 'RIFE',
      status: 'Queued',
      progress: '0%',
    },
    {
      name: 'old-footage.mp4',
      model: 'DenoiseNet',
      status: 'Done',
      progress: '100%',
    },
  ];

  readonly gpuHistory = [55, 70, 100, 72, 60, 100, 85, 68, 100, 80, 58, 100, 75, 100, 85, 100];
  readonly gpuLabels = { start: '−2 min', end: 'now' };
  readonly vramSegments: NDonutSegment[] = [
    { label: 'Model Active', value: 78, displayValue: '9.4 GB', color: 'blue-violet' },
    { label: 'Overhead', value: 10, displayValue: '1.2 GB', color: 'violet-pink' },
    { label: 'Free', value: 12, displayValue: '1.4 GB', color: 'neutral' },
  ];
  readonly sparklinePoints = [22, 18, 20, 15, 16, 10, 8, 12, 6];

  activeTab = 'overview';
  selectedModel = 'enhance';

  readonly breadcrumbChevronItems: NBreadcrumbItem[] = [
    { icon: 'home', url: '#' },
    { label: 'Projects', url: '#' },
    { label: 'Anime Collection', url: '#' },
    { label: 'Episode 12' },
  ];
  readonly breadcrumbSlashItems: NBreadcrumbItem[] = [
    { label: 'Dashboard', url: '#' },
    { label: 'Queue', url: '#' },
    { label: 'Processing' },
  ];
  currentStep = 2;

  onSpeedDialAction(action: string): void {
    alert(`${action} clicked!`);
  }

  setTheme(theme: NeuralThemeName): void {
    this.themeService.setTheme(theme);
  }

  setActiveTab(tab: string): void {
    this.activeTab = tab;
  }

  setSelectedModel(model: string): void {
    this.selectedModel = model;
  }
}
