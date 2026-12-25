import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NInput } from '../input/input.component.js';
import { NDialogComponent } from './dialog.component.js';
import type { NDialogPosition } from './dialog.types.js';

@Component({
  selector: 'n-dialog-basic-demo',
  standalone: true,
  imports: [NButton, NDialogComponent, NInput],
  template: `
    <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">
      <n-button variant="primary" size="sm" (click)="open.set(true)">
        Edit profile
      </n-button>
      <n-button variant="outline" size="sm" (click)="maximizableOpen.set(true)">
        Maximizable modal
      </n-button>
    </div>

    <n-dialog
      [(visible)]="open"
      header="Edit deployment profile"
      description="Configure default edge region and ISR invalidation TTL."
      size="md"
    >
      <div style="display:grid;gap:14px">
        <n-input label="Workspace name" placeholder="neural-prod-edge" />
        <n-input label="Default region" placeholder="iad1 (US East)" />
      </div>
      <div nDialogFooter style="display:flex;gap:8px">
        <n-button variant="secondary" size="sm" (click)="open.set(false)">Cancel</n-button>
        <n-button variant="primary" size="sm" (click)="open.set(false)">Save changes</n-button>
      </div>
    </n-dialog>

    <n-dialog
      [(visible)]="maximizableOpen"
      header="SSR Telemetry Inspector"
      description="Inspect route policy headers, cache tags, and hydration diagnostics."
      size="lg"
      [maximizable]="true"
    >
      <p style="margin:0;color:var(--n-text-2);line-height:1.65">
        Click the expand button in the header to toggle full-viewport workspace mode. Press Escape or click the mask to dismiss.
      </p>
      <div nDialogFooter style="display:flex;gap:8px">
        <n-button variant="primary" size="sm" (click)="maximizableOpen.set(false)">Done</n-button>
      </div>
    </n-dialog>
  `,
})
class DialogBasicDemo {
  readonly open = signal(false);
  readonly maximizableOpen = signal(false);
}

@Component({
  selector: 'n-dialog-positions-demo',
  standalone: true,
  imports: [NButton, NDialogComponent],
  template: `
    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;max-width:440px">
      @for (pos of positions; track pos) {
        <n-button variant="secondary" size="sm" (click)="openAt(pos)">{{ pos }}</n-button>
      }
    </div>

    <n-dialog
      [(visible)]="visible"
      [position]="activePos()"
      [header]="'Position: ' + activePos()"
      size="sm"
    >
      <p style="margin:0;color:var(--n-text-2);line-height:1.6">
        Declarative modal anchored at <strong>{{ activePos() }}</strong> via Angular CDK global position strategy.
      </p>
      <div nDialogFooter>
        <n-button variant="primary" size="sm" (click)="visible.set(false)">Close</n-button>
      </div>
    </n-dialog>
  `,
})
class DialogPositionsDemo {
  readonly visible = signal(false);
  readonly activePos = signal<NDialogPosition>('center');
  readonly positions: NDialogPosition[] = [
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

  openAt(pos: NDialogPosition): void {
    this.activePos.set(pos);
    this.visible.set(true);
  }
}

@Component({
  selector: 'n-dialog-non-modal-demo',
  standalone: true,
  imports: [NButton, NDialogComponent, NInput],
  template: `
    <div style="display:grid;gap:14px;width:min(360px,90vw)">
      <n-input label="Release name" placeholder="Winter launch" />
      <n-button variant="secondary" size="sm" (click)="open.set(!open())">
        {{ open() ? 'Hide checklist' : 'Show checklist' }}
      </n-button>
    </div>

    <n-dialog
      [(visible)]="open"
      header="Release checklist"
      position="bottomright"
      size="sm"
      [modal]="false"
    >
      <p style="margin:0;color:var(--n-text-2);line-height:1.6">
        The page behind stays active, and Tab moves between both.
      </p>
      <div nDialogFooter>
        <n-button variant="primary" size="sm" (click)="open.set(false)">Done</n-button>
      </div>
    </n-dialog>
  `,
})
class DialogNonModalDemo {
  readonly open = signal(false);
}

const meta: Meta<NDialogComponent> = {
  title: 'Overlay/Dialog',
  component: NDialogComponent,
  decorators: [
    moduleMetadata({
      imports: [NDialogComponent, NButton, NInput, DialogBasicDemo, DialogPositionsDemo, DialogNonModalDemo],
    }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    header: { control: 'text', table: { category: 'Inputs' } },
    description: { control: 'text', table: { category: 'Inputs' } },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg', 'xl', 'fullscreen'],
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
    modal: { control: 'boolean', table: { category: 'Inputs' } },
    maximizable: { control: 'boolean', table: { category: 'Inputs' } },
    closable: { control: 'boolean', table: { category: 'Inputs' } },
    dismissableMask: { control: 'boolean', table: { category: 'Inputs' } },
    closeOnEscape: { control: 'boolean', table: { category: 'Inputs' } },
    ariaLabel: { control: 'text', table: { category: 'Inputs' } },
  },
  args: {
    header: 'Configure Route Policy',
    description: 'Define cache revalidation and CSP directives for this route.',
    size: 'md',
    position: 'center',
    modal: true,
    maximizable: true,
    closable: true,
    dismissableMask: true,
    closeOnEscape: true,
  },
};

export default meta;
type Story = StoryObj<NDialogComponent>;

export const Basic: Story = {
  render: () => ({
    template: `<n-dialog-basic-demo />`,
  }),
};

export const PreviewOpen: Story = {
  name: 'Preview Open',
  render: () => ({
    props: { open: true },
    template: `
      <div style="min-height:360px;display:flex;align-items:center;justify-content:center">
        <n-button variant="primary" size="sm" (click)="open = true">Open Dialog</n-button>
        <n-dialog
          [(visible)]="open"
          header="Edit deployment profile"
          description="Update route cache headers and canary rollout thresholds."
          size="sm"
          [maximizable]="true"
        >
          <div style="display:grid;gap:12px">
            <n-input label="Environment" value="production-iad1" />
            <n-input label="Stale-While-Revalidate (s)" value="300" />
          </div>
          <div nDialogFooter style="display:flex;gap:8px">
            <n-button variant="secondary" size="sm" (click)="open = false">Cancel</n-button>
            <n-button variant="primary" size="sm" (click)="open = false">Save policy</n-button>
          </div>
        </n-dialog>
      </div>
    `,
  }),
};

export const Positions: Story = {
  render: () => ({
    template: `<n-dialog-positions-demo />`,
  }),
};

export const NonModal: Story = {
  name: 'Non-Modal',
  render: () => ({
    template: `<n-dialog-non-modal-demo />`,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: { ...args, open: false },
    template: `
      <div style="display:flex;justify-content:center;align-items:center;min-height:120px">
        <n-button variant="primary" (click)="open = true">Show Dialog</n-button>
        <n-dialog
          [(visible)]="open"
          [header]="header"
          [description]="description"
          [size]="size"
          [position]="position"
          [modal]="modal"
          [maximizable]="maximizable"
          [closable]="closable"
          [dismissableMask]="dismissableMask"
          [closeOnEscape]="closeOnEscape"
          [ariaLabel]="ariaLabel"
        >
          <p style="margin:0;color:var(--n-text-2);line-height:1.65">
            Project any Angular form, table, or inspector inside <code>&lt;n-dialog&gt;</code> with two-way <code>[(visible)]</code> binding.
          </p>
          <div nDialogFooter style="display:flex;gap:8px">
            <n-button variant="secondary" size="sm" (click)="open = false">Cancel</n-button>
            <n-button variant="primary" size="sm" (click)="open = false">Apply</n-button>
          </div>
        </n-dialog>
      </div>
    `,
  }),
};
