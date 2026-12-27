import { Component, inject, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NMessageService } from '../message/message.service.js';
import type { NMessageSeverity, NToastMessage } from '../message/message.types.js';
import { NToastComponent } from './toast.component.js';
import { NToastService } from './toast.service.js';
import type { NToastPosition } from './toast.types.js';

@Component({
  selector: 'n-toast-basic-demo',
  standalone: true,
  imports: [NButton, NToastComponent],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:560px">
      <n-button variant="primary" size="sm" (click)="push('success', 'Release promoted', 'Edge cache warmed across 14 regions.')">
        Success
      </n-button>
      <n-button variant="secondary" size="sm" (click)="push('info', 'Hydration telemetry', '8 deferred blocks hydrated in 24ms.')">
        Info
      </n-button>
      <n-button variant="outline" size="sm" (click)="push('warn', 'Canary threshold', 'Cohort B latency exceeded 180ms.')">
        Warn
      </n-button>
      <n-button variant="danger" size="sm" (click)="push('error', 'Origin rejected', 'Blocked cross-origin POST to /api/chat.')">
        Error
      </n-button>
      <n-button variant="ghost" size="sm" (click)="push('secondary', 'Sync complete', 'Local tokens matched manifest.')">
        Secondary
      </n-button>
      <n-button variant="secondary" size="sm" (click)="push('contrast', 'Maintenance window', 'Scheduled upgrade at 02:00 UTC.')">
        Contrast
      </n-button>
    </div>
    <n-toast key="toast-basic" position="top-end" />
  `,
})
class ToastBasicDemo {
  private readonly messageService = inject(NMessageService);

  push(severity: NMessageSeverity, summary: string, detail: string): void {
    this.messageService.add({
      key: 'toast-basic',
      severity,
      summary,
      detail,
      life: 3500,
    });
  }
}

@Component({
  selector: 'n-toast-positions-demo',
  standalone: true,
  imports: [NButton, NToastComponent],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:520px">
      @for (pos of positions; track pos) {
        <n-button variant="secondary" size="sm" (click)="showAt(pos)">
          {{ pos }}
        </n-button>
      }
    </div>
    <n-toast key="toast-pos" [position]="activePosition()" />
  `,
})
class ToastPositionsDemo {
  private readonly messageService = inject(NMessageService);
  readonly activePosition = signal<NToastPosition>('top-end');
  readonly positions: NToastPosition[] = [
    'top-start',
    'top-center',
    'top-end',
    'bottom-start',
    'bottom-center',
    'bottom-end',
    'center',
  ];

  showAt(pos: NToastPosition): void {
    this.activePosition.set(pos);
    this.messageService.add({
      key: 'toast-pos',
      severity: 'info',
      summary: `Position: ${pos}`,
      detail: `Directional entrance animation anchored to ${pos}.`,
      life: 3000,
    });
  }
}

@Component({
  selector: 'n-toast-sticky-demo',
  standalone: true,
  imports: [NButton, NToastComponent],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">
      <n-button variant="primary" size="sm" (click)="showSticky()">
        Sticky Toast
      </n-button>
      <n-button variant="outline" size="sm" (click)="showMultiple()">
        Add 3 Toasts
      </n-button>
      <n-button variant="secondary" size="sm" (click)="clear()">
        Clear All
      </n-button>
    </div>
    <n-toast key="toast-sticky" position="bottom-end" />
  `,
})
class ToastStickyDemo {
  private readonly messageService = inject(NMessageService);

  showSticky(): void {
    this.messageService.add({
      key: 'toast-sticky',
      severity: 'warn',
      summary: 'Manual confirmation required',
      detail: 'Sticky notifications stay visible until manually dismissed.',
      sticky: true,
    });
  }

  showMultiple(): void {
    this.messageService.addAll([
      { key: 'toast-sticky', severity: 'success', summary: 'Build finished', detail: 'Bundle size: 28.4 kB gzip.' },
      { key: 'toast-sticky', severity: 'info', summary: 'Canary verified', detail: '14 / 14 security checks passed.' },
      { key: 'toast-sticky', severity: 'error', summary: 'Webhook retry', detail: 'Retrying purge hook in 5s.' },
    ]);
  }

  clear(): void {
    this.messageService.clear('toast-sticky');
  }
}

@Component({
  selector: 'n-toast-service-demo',
  standalone: true,
  imports: [NButton],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">
      <n-button variant="primary" size="sm" (click)="toast.success('Deployment live on Vercel Edge.', { title: 'Success' })">
        NToastService.success()
      </n-button>
      <n-button variant="danger" size="sm" (click)="toast.error('Rate limit exceeded on /api/ai.', { title: '429 Throttled' })">
        NToastService.error()
      </n-button>
      <n-button variant="outline" size="sm" (click)="showThree()">
        Three at once
      </n-button>
      <n-button variant="secondary" size="sm" (click)="toast.dismissAll()">
        dismissAll()
      </n-button>
    </div>
  `,
})
class ToastServiceDemo {
  readonly toast = inject(NToastService);

  showThree(): void {
    this.toast.info('Build started.', { sticky: true });
    this.toast.warning(
      'Two regions answer slower than usual. The release waits until they are back to normal.',
      { title: 'Release on hold', sticky: true },
    );
    this.toast.success('Tests passed.', { sticky: true });
  }
}

const PREVIEW_MESSAGES: NToastMessage[] = [
  {
    severity: 'success',
    summary: 'Deployment promoted',
    detail: 'Edge cache warmed across 14 global regions.',
    sticky: true,
  },
  {
    severity: 'info',
    summary: 'Canary security verified',
    detail: 'All 14 threat checks (T1–T14) passed with zero leaks.',
    sticky: true,
  },
  {
    severity: 'error',
    summary: 'Origin check rejected',
    detail: 'Blocked unauthenticated POST to /api/purge.',
    sticky: true,
  },
];

const meta: Meta<NToastComponent> = {
  title: 'Messages/Toast',
  component: NToastComponent,
  decorators: [
    moduleMetadata({
      imports: [
        NToastComponent,
        NButton,
        ToastBasicDemo,
        ToastPositionsDemo,
        ToastStickyDemo,
        ToastServiceDemo,
      ],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    position: {
      control: 'select',
      options: [
        'top-start',
        'top-end',
        'bottom-start',
        'bottom-end',
        'top-right',
        'top-left',
        'top-center',
        'bottom-right',
        'bottom-left',
        'bottom-center',
        'center',
      ],
      table: { category: 'Inputs' },
    },
    life: { control: 'number', table: { category: 'Inputs' } },
    closable: { control: 'boolean', table: { category: 'Inputs' } },
    preventOpenDuplicates: { control: 'boolean', table: { category: 'Inputs' } },
  },
  args: {
    position: 'top-end',
    life: 3000,
    closable: true,
    preventOpenDuplicates: false,
  },
};

export default meta;
type Story = StoryObj<NToastComponent>;

export const Basic: Story = {
  render: () => ({
    template: `<n-toast-basic-demo />`,
  }),
};

export const PreviewOpen: Story = {
  name: 'Preview Open',
  render: () => ({
    props: { seed: PREVIEW_MESSAGES },
    template: `
      <div style="min-height:360px;width:440px">
        <n-toast position="center" [initialMessages]="seed" />
      </div>
    `,
  }),
};

export const Positions: Story = {
  render: () => ({
    template: `<n-toast-positions-demo />`,
  }),
};

export const StickyAndMultiple: Story = {
  name: 'Sticky & Multiple',
  render: () => ({
    template: `<n-toast-sticky-demo />`,
  }),
};

export const ServiceApi: Story = {
  name: 'NToastService',
  render: () => ({
    template: `<n-toast-service-demo />`,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: { ...args, seed: PREVIEW_MESSAGES.slice(0, 1) },
    template: `
      <div style="min-height:240px;width:440px">
        <n-toast
          [position]="position"
          [life]="life"
          [closable]="closable"
          [preventOpenDuplicates]="preventOpenDuplicates"
          [initialMessages]="seed"
        />
      </div>
    `,
  }),
};
