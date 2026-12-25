import { Component, inject, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NConfirmDialog } from './confirm-dialog.component.js';
import { NConfirmationService } from './confirmation.service.js';
import type {
  NConfirmationFocus,
  NConfirmDialogPosition,
} from './confirmation.types.js';

@Component({
  selector: 'n-confirm-dialog-demo',
  standalone: true,
  imports: [NButton, NConfirmDialog],
  template: `
    <div style="display:flex;flex-direction:column;align-items:center;gap:14px">
      <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">
        <n-button variant="primary" size="sm" (click)="confirmPublish()">
          Publish release
        </n-button>
        <n-button variant="danger" size="sm" (click)="confirmDelete()">
          Delete workspace
        </n-button>
        <n-button variant="outline" size="sm" (click)="confirmWarning()">
          Rollback canary
        </n-button>
      </div>
      @if (status()) {
        <span style="font-size:12px;color:var(--n-text-2)">{{ status() }}</span>
      }
      <n-confirm-dialog key="demo-basic" />
    </div>
  `,
})
class ConfirmDialogBasicDemo {
  private readonly confirm = inject(NConfirmationService);
  readonly status = signal('Click an action to trigger NConfirmDialog');

  confirmPublish(): void {
    this.confirm.confirm({
      key: 'demo-basic',
      header: 'Publish production release?',
      message: 'This will promote release v0.3.0 to 100% of edge traffic.',
      severity: 'info',
      acceptLabel: 'Publish',
      rejectLabel: 'Cancel',
      accept: () => this.status.set('Confirmed: Release promotion queued.'),
      reject: () => this.status.set('Cancelled: Release remains in staging.'),
    });
  }

  confirmDelete(): void {
    this.confirm.confirm({
      key: 'demo-basic',
      header: 'Delete workspace permanently?',
      message: 'All deployments, cache rules, and environment keys will be removed. This cannot be undone.',
      severity: 'danger',
      acceptLabel: 'Delete workspace',
      rejectLabel: 'Keep workspace',
      accept: () => this.status.set('Confirmed: Workspace scheduled for deletion.'),
      reject: () => this.status.set('Cancelled: Workspace preserved.'),
    });
  }

  confirmWarning(): void {
    this.confirm.confirm({
      key: 'demo-basic',
      header: 'Rollback canary cohort?',
      message: 'Active sessions pinned to v0.3.0-rc will fall back to the previous stable build.',
      severity: 'warning',
      acceptLabel: 'Rollback now',
      rejectLabel: 'Stay on canary',
      accept: () => this.status.set('Confirmed: Canary rolled back to stable.'),
      reject: () => this.status.set('Cancelled: Canary remains active.'),
    });
  }
}

@Component({
  selector: 'n-confirm-dialog-position-demo',
  standalone: true,
  imports: [NButton, NConfirmDialog],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:460px">
      @for (pos of positions; track pos) {
        <n-button variant="secondary" size="sm" (click)="openAt(pos)">
          {{ pos }}
        </n-button>
      }
      <n-confirm-dialog key="demo-pos" />
    </div>
  `,
})
class ConfirmDialogPositionDemo {
  private readonly confirm = inject(NConfirmationService);
  readonly positions: NConfirmDialogPosition[] = [
    'topleft',
    'top',
    'topright',
    'left',
    'center',
    'right',
    'bottomleft',
    'bottom',
    'bottomright',
  ];

  openAt(position: NConfirmDialogPosition): void {
    this.confirm.confirm({
      key: 'demo-pos',
      position,
      header: `Anchored: ${position}`,
      message: `ConfirmDialog positioned at "${position}" via Angular CDK global overlay.`,
      severity: 'info',
      acceptLabel: 'Got it',
      rejectLabel: 'Close',
    });
  }
}

@Component({
  selector: 'n-confirm-dialog-focus-demo',
  standalone: true,
  imports: [NButton, NConfirmDialog],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center">
      @for (option of options; track option) {
        <n-button variant="secondary" size="sm" (click)="open(option)">
          {{ option }}
        </n-button>
      }
      <n-confirm-dialog key="demo-focus" />
    </div>
  `,
})
class ConfirmDialogFocusDemo {
  private readonly confirm = inject(NConfirmationService);
  readonly options: NConfirmationFocus[] = ['reject', 'accept', 'none'];

  open(defaultFocus: NConfirmationFocus): void {
    this.confirm.confirm({
      key: 'demo-focus',
      defaultFocus,
      header: 'Send the weekly report?',
      message: 'Everyone on the list gets it now.',
      severity: 'info',
      acceptLabel: 'Send',
      rejectLabel: 'Not yet',
    });
  }
}

const meta: Meta<NConfirmDialog> = {
  title: 'Overlay/Confirm Dialog',
  component: NConfirmDialog,
  decorators: [
    moduleMetadata({
      imports: [
        NConfirmDialog,
        NButton,
        ConfirmDialogBasicDemo,
        ConfirmDialogPositionDemo,
        ConfirmDialogFocusDemo,
      ],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    header: { control: 'text', table: { category: 'Inputs' } },
    message: { control: 'text', table: { category: 'Inputs' } },
    severity: {
      control: 'select',
      options: ['info', 'warning', 'danger', 'success'],
      table: { category: 'Inputs' },
    },
    position: {
      control: 'select',
      options: [
        'center',
        'top',
        'bottom',
        'left',
        'right',
        'topleft',
        'topright',
        'bottomleft',
        'bottomright',
      ],
      table: { category: 'Inputs' },
    },
    acceptLabel: { control: 'text', table: { category: 'Inputs' } },
    rejectLabel: { control: 'text', table: { category: 'Inputs' } },
    defaultFocus: {
      control: 'select',
      options: ['reject', 'accept', 'none'],
      table: { category: 'Inputs' },
    },
    closable: { control: 'boolean', table: { category: 'Inputs' } },
    dismissableMask: { control: 'boolean', table: { category: 'Inputs' } },
  },
  args: {
    header: 'Delete deployment?',
    message: 'This removes the immutable edge snapshot and invalidates active preview links.',
    severity: 'danger',
    position: 'center',
    acceptLabel: 'Delete',
    rejectLabel: 'Cancel',
    defaultFocus: 'reject',
    closable: true,
    dismissableMask: true,
  },
};

export default meta;
type Story = StoryObj<NConfirmDialog>;

export const Basic: Story = {
  render: () => ({
    template: `<n-confirm-dialog-demo />`,
  }),
};

export const PreviewOpen: Story = {
  name: 'Preview Open',
  render: () => ({
    props: { open: true },
    template: `
      <div style="min-height:320px;display:flex;align-items:center;justify-content:center">
        <n-button variant="danger" size="sm" (click)="open = true">Delete workspace</n-button>
        <n-confirm-dialog
          [(visible)]="open"
          header="Delete production workspace?"
          message="All edge cache rules, canary weights, and SSR snapshots will be permanently removed."
          severity="danger"
          acceptLabel="Delete workspace"
          rejectLabel="Cancel"
        />
      </div>
    `,
  }),
};

export const Positions: Story = {
  render: () => ({
    template: `<n-confirm-dialog-position-demo />`,
  }),
};

export const InitialFocus: Story = {
  name: 'Initial Focus',
  render: () => ({
    template: `<n-confirm-dialog-focus-demo />`,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: { ...args, open: false },
    template: `
      <div style="display:flex;justify-content:center;align-items:center;min-height:120px">
        <n-button variant="primary" (click)="open = true">Open ConfirmDialog</n-button>
        <n-confirm-dialog
          [(visible)]="open"
          [header]="header"
          [message]="message"
          [severity]="severity"
          [position]="position"
          [acceptLabel]="acceptLabel"
          [rejectLabel]="rejectLabel"
          [defaultFocus]="defaultFocus"
          [closable]="closable"
          [dismissableMask]="dismissableMask"
        />
      </div>
    `,
  }),
};
