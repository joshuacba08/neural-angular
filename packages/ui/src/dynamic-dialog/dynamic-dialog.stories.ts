import { afterNextRender, Component, inject, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NBadge } from '../badge/badge.component.js';
import { NButton } from '../button/button.component.js';
import { NDynamicDialogRef } from './dynamic-dialog-ref.js';
import { NDynamicDialogService } from './dynamic-dialog.service.js';
import { N_DYNAMIC_DIALOG_DATA } from './dynamic-dialog.tokens.js';

interface EdgeRegionOption {
  id: string;
  label: string;
  latency: string;
  tier: string;
}

@Component({
  selector: 'n-dynamic-region-picker',
  standalone: true,
  imports: [NButton, NBadge],
  template: `
    <div style="display:grid;gap:10px">
      @for (region of data.regions; track region.id) {
        <button
          type="button"
          (click)="select(region)"
          style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-radius:12px;border:1px solid var(--n-border-1);background:var(--n-surface-1);color:var(--n-text-1);cursor:pointer;text-align:left"
        >
          <div>
            <div style="font-size:13px;font-weight:600">{{ region.label }}</div>
            <div style="font-size:12px;color:var(--n-text-2)">{{ region.id }} · {{ region.tier }}</div>
          </div>
          <n-badge variant="primary">{{ region.latency }}</n-badge>
        </button>
      }
      <div style="display:flex;justify-content:flex-end;margin-top:6px">
        <n-button variant="secondary" size="sm" (click)="ref.close()">Dismiss</n-button>
      </div>
    </div>
  `,
})
class DynamicRegionPickerComponent {
  readonly data = inject<{ regions: EdgeRegionOption[] }>(N_DYNAMIC_DIALOG_DATA);
  readonly ref = inject(NDynamicDialogRef<EdgeRegionOption>);

  select(region: EdgeRegionOption): void {
    this.ref.close(region);
  }
}

const SAMPLE_REGIONS: EdgeRegionOption[] = [
  { id: 'iad1', label: 'US East · Washington D.C.', latency: '14ms', tier: 'Primary Edge' },
  { id: 'fra1', label: 'EU Central · Frankfurt', latency: '22ms', tier: 'Multi-region' },
  { id: 'hnd1', label: 'Asia Pacific · Tokyo', latency: '31ms', tier: 'Canary Ready' },
];

@Component({
  selector: 'n-dynamic-dialog-demo',
  standalone: true,
  imports: [NButton],
  template: `
    <div style="display:flex;flex-direction:column;align-items:center;gap:12px">
      <n-button variant="primary" size="sm" (click)="openRegionPicker()">
        Select Edge Region (Dynamic Component)
      </n-button>
      <span style="font-size:12px;color:var(--n-text-2)">{{ selected() }}</span>
    </div>
  `,
})
class DynamicDialogBasicDemo {
  private readonly dynamicDialog = inject(NDynamicDialogService);
  readonly selected = signal('No region selected yet');

  openRegionPicker(): void {
    const ref = this.dynamicDialog.open<{ regions: EdgeRegionOption[] }, EdgeRegionOption>(
      DynamicRegionPickerComponent,
      {
        header: 'Choose primary SSR region',
        description: 'Dynamically mounted Angular component receiving typed N_DYNAMIC_DIALOG_DATA.',
        size: 'md',
        maximizable: true,
        data: { regions: SAMPLE_REGIONS },
      },
    );

    ref.afterClosed().subscribe((choice) => {
      if (choice) {
        this.selected.set(`Selected: ${choice.label} (${choice.id})`);
      }
    });
  }
}

@Component({
  selector: 'n-dynamic-dialog-preview',
  standalone: true,
  imports: [NButton],
  template: `
    <div style="min-height:380px;display:flex;align-items:center;justify-content:center">
      <n-button variant="primary" size="sm" (click)="open()">Open Dynamic Dialog</n-button>
    </div>
  `,
})
class DynamicDialogPreviewDemo {
  private readonly dynamicDialog = inject(NDynamicDialogService);

  constructor() {
    afterNextRender(() => this.open());
  }

  open(): void {
    this.dynamicDialog.open<{ regions: EdgeRegionOption[] }, EdgeRegionOption>(
      DynamicRegionPickerComponent,
      {
        header: 'Select primary SSR region',
        description: 'Injected via NDynamicDialogService with typed result stream.',
        size: 'sm',
        data: { regions: SAMPLE_REGIONS },
      },
    );
  }
}

const meta: Meta = {
  title: 'Overlay/Dynamic Dialog',
  decorators: [
    moduleMetadata({
      imports: [
        NButton,
        NBadge,
        DynamicRegionPickerComponent,
        DynamicDialogBasicDemo,
        DynamicDialogPreviewDemo,
      ],
    }),
  ],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj;

export const Basic: Story = {
  render: () => ({
    template: `<n-dynamic-dialog-demo />`,
  }),
};

export const PreviewOpen: Story = {
  name: 'Preview Open',
  render: () => ({
    template: `<n-dynamic-dialog-preview />`,
  }),
};
