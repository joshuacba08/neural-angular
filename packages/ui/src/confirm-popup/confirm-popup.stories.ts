import { afterNextRender, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NConfirmationService } from '../confirm-dialog/confirmation.service.js';
import { NConfirmPopup } from './confirm-popup.component.js';

@Component({
  selector: 'n-confirm-popup-demo',
  standalone: true,
  imports: [NButton, NConfirmPopup],
  template: `
    <div style="display:flex;flex-direction:column;align-items:center;gap:14px;min-height:180px;justify-content:center">
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        <n-button variant="secondary" size="sm" (click)="confirmSave($event)">
          Save draft
        </n-button>
        <n-button variant="danger" size="sm" (click)="confirmDelete($event)">
          Delete token
        </n-button>
      </div>
      <span style="font-size:12px;color:var(--n-text-2)">{{ status() }}</span>
      <n-confirm-popup key="popup-basic" />
    </div>
  `,
})
class ConfirmPopupBasicDemo {
  private readonly confirm = inject(NConfirmationService);
  readonly status = signal('Click a button to anchor NConfirmPopup to its trigger');

  confirmSave(event: Event): void {
    this.confirm.confirm({
      key: 'popup-basic',
      target: event.currentTarget,
      header: 'Save changes?',
      message: 'Update the active route policy in staging.',
      severity: 'info',
      acceptLabel: 'Save',
      rejectLabel: 'Cancel',
      accept: () => this.status.set('Accepted: Draft saved.'),
      reject: () => this.status.set('Rejected: Changes discarded.'),
    });
  }

  confirmDelete(event: Event): void {
    this.confirm.confirm({
      key: 'popup-basic',
      target: event.currentTarget,
      header: 'Revoke API key?',
      message: 'Edge workers using this token will lose access immediately.',
      severity: 'danger',
      acceptLabel: 'Revoke',
      rejectLabel: 'Keep',
      accept: () => this.status.set('Accepted: API token revoked.'),
      reject: () => this.status.set('Rejected: Token kept active.'),
    });
  }
}

@Component({
  selector: 'n-confirm-popup-preview',
  standalone: true,
  imports: [NButton, NConfirmPopup],
  template: `
    <div style="display:flex;flex-direction:column;align-items:center;padding-top:28px;min-height:260px">
      <n-button #triggerBtn variant="danger" size="sm" (click)="open($event)">
        Revoke deployment key
      </n-button>
      <n-confirm-popup #cp position="bottom" />
    </div>
  `,
})
class ConfirmPopupPreviewDemo {
  private readonly triggerBtn = viewChild('triggerBtn', { read: ElementRef });
  private readonly cp = viewChild<NConfirmPopup>('cp');

  constructor() {
    afterNextRender(() => {
      const el = this.triggerBtn();
      if (el) {
        this.cp()?.confirm(el, {
          header: 'Revoke edge key?',
          message: 'Active workers authenticating with this key will fail immediately.',
          severity: 'danger',
          acceptLabel: 'Revoke',
          rejectLabel: 'Cancel',
        });
      }
    });
  }

  open(event: Event): void {
    this.cp()?.confirm(event, {
      header: 'Revoke edge key?',
      message: 'Active workers authenticating with this key will fail immediately.',
      severity: 'danger',
      acceptLabel: 'Revoke',
      rejectLabel: 'Cancel',
    });
  }
}

const meta: Meta<NConfirmPopup> = {
  title: 'Overlay/Confirm Popup',
  component: NConfirmPopup,
  decorators: [
    moduleMetadata({
      imports: [NConfirmPopup, NButton, ConfirmPopupBasicDemo, ConfirmPopupPreviewDemo],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    position: {
      control: 'select',
      options: ['top', 'bottom', 'left', 'right'],
      table: { category: 'Inputs' },
    },
    severity: {
      control: 'select',
      options: ['info', 'warning', 'danger', 'success'],
      table: { category: 'Inputs' },
    },
    acceptLabel: { control: 'text', table: { category: 'Inputs' } },
    rejectLabel: { control: 'text', table: { category: 'Inputs' } },
    defaultFocus: {
      control: 'select',
      options: ['reject', 'accept', 'none'],
      table: { category: 'Inputs' },
    },
    dismissable: { control: 'boolean', table: { category: 'Inputs' } },
  },
  args: {
    position: 'bottom',
    severity: 'warning',
    acceptLabel: 'Confirm',
    rejectLabel: 'Cancel',
    defaultFocus: 'reject',
    dismissable: true,
  },
};

export default meta;
type Story = StoryObj<NConfirmPopup>;

export const Basic: Story = {
  render: () => ({
    template: `<n-confirm-popup-demo />`,
  }),
};

export const PreviewOpen: Story = {
  name: 'Preview Open',
  render: () => ({
    template: `<n-confirm-popup-preview />`,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="display:flex;justify-content:center;align-items:center;min-height:200px">
        <n-button
          variant="outline"
          (click)="cp.confirm($event, { header: 'Confirm action', message: 'Proceed with this inline change?', severity: severity })"
        >
          Trigger ConfirmPopup
        </n-button>
        <n-confirm-popup
          #cp
          [position]="position"
          [severity]="severity"
          [acceptLabel]="acceptLabel"
          [rejectLabel]="rejectLabel"
          [defaultFocus]="defaultFocus"
          [dismissable]="dismissable"
        />
      </div>
    `,
  }),
};
