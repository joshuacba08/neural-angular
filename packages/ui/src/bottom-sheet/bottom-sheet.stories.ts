import { Component, inject, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NBottomSheetRef } from './bottom-sheet-ref.js';
import { NBottomSheet } from './bottom-sheet.component.js';
import { NBottomSheetService } from './bottom-sheet.service.js';
import { N_BOTTOM_SHEET_DATA } from './bottom-sheet.tokens.js';

@Component({
  selector: 'n-bottom-sheet-regions-demo',
  imports: [NButton],
  template: `
    <div style="display:grid;gap:8px">
      @for (region of regions; track region) {
        <n-button variant="secondary" (click)="ref.close(region)">{{
          region
        }}</n-button>
      }
    </div>
  `,
})
class RegionsDemo {
  protected readonly regions = inject(N_BOTTOM_SHEET_DATA) as string[];
  protected readonly ref = inject(NBottomSheetRef);
}

@Component({
  selector: 'n-bottom-sheet-service-demo',
  imports: [NButton],
  template: `
    <div style="display:grid;justify-items:center;gap:12px">
      <n-button (click)="choose()">Choose region</n-button>
      <span style="color:var(--n-text-2)">Region: {{ region() }}</span>
    </div>
  `,
})
class ServiceDemo {
  private readonly sheets = inject(NBottomSheetService);
  protected readonly region = signal('none');

  protected choose(): void {
    this.sheets
      .open<string[], string>(RegionsDemo, {
        header: 'Choose region',
        data: ['Frankfurt', 'Madrid', 'São Paulo'],
      })
      .afterClosed()
      .subscribe((region) => this.region.set(region ?? this.region()));
  }
}

const meta: Meta<NBottomSheet> = {
  title: 'Overlay/Bottom Sheet',
  component: NBottomSheet,
  decorators: [
    moduleMetadata({ imports: [NBottomSheet, NButton, ServiceDemo] }),
  ],
  tags: ['!autodocs'],
  argTypes: {
    header: { control: 'text', table: { category: 'Inputs' } },
    description: { control: 'text', table: { category: 'Inputs' } },
    ariaLabel: { control: 'text', table: { category: 'Inputs' } },
    closable: { control: 'boolean', table: { category: 'Inputs' } },
    dismissableMask: { control: 'boolean', table: { category: 'Inputs' } },
    closeOnEscape: { control: 'boolean', table: { category: 'Inputs' } },
    dragToClose: { control: 'boolean', table: { category: 'Inputs' } },
  },
  args: {
    header: 'Filters',
    description: 'Choose which deployments to show.',
    closable: true,
    dismissableMask: true,
    closeOnEscape: true,
    dragToClose: true,
  },
};

export default meta;
type Story = StoryObj<NBottomSheet>;

const content = `
  <div style="display:grid;gap:10px">
    <div style="padding:14px;border:1px solid var(--n-border-1);border-radius:12px">Production</div>
    <div style="padding:14px;border:1px solid var(--n-border-1);border-radius:12px">Preview</div>
  </div>
`;

export const Basic: Story = {
  render: () => ({
    props: { open: false },
    template: `
      <n-button (click)="open = true">Show filters</n-button>
      <n-bottom-sheet [(visible)]="open" header="Filters" description="Choose which deployments to show.">
        ${content}
        <div nBottomSheetFooter>
          <n-button (click)="open = false">Apply</n-button>
        </div>
      </n-bottom-sheet>
    `,
  }),
};

export const FromCode: Story = {
  render: () => ({ template: `<n-bottom-sheet-service-demo />` }),
};

export const PreviewOpen: Story = {
  name: 'Preview Open',
  render: () => ({
    props: { open: true },
    template: `
      <div style="min-height:380px;display:flex;align-items:center;justify-content:center">
        <n-button (click)="open = true">Show filters</n-button>
        <n-bottom-sheet [(visible)]="open" header="Filters" description="Choose which deployments to show.">
          ${content}
          <div nBottomSheetFooter>
            <n-button (click)="open = false">Apply</n-button>
          </div>
        </n-bottom-sheet>
      </div>
    `,
  }),
};

export const Playground: Story = {
  render: (args) => ({
    props: { ...args, open: false },
    template: `
      <n-button (click)="open = true">Open sheet</n-button>
      <n-bottom-sheet
        [(visible)]="open"
        [header]="header"
        [description]="description"
        [ariaLabel]="ariaLabel"
        [closable]="closable"
        [dismissableMask]="dismissableMask"
        [closeOnEscape]="closeOnEscape"
        [dragToClose]="dragToClose"
      >
        ${content}
      </n-bottom-sheet>
    `,
  }),
};
