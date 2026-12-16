import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NIcon } from '../icon/icon.component.js';
import { NInput } from '../input/input.component.js';
import { NInplace } from './inplace.component.js';

@Component({
  selector: 'n-inplace-demo',
  standalone: true,
  imports: [NInplace, NIcon, NInput],
  template: `
    <div style="display:grid;gap:14px;width:min(480px,90vw)">
      <div style="padding:18px;border:1px solid var(--n-border-1);border-radius:14px;background:var(--n-surface-1);display:grid;gap:10px">
        <span style="font-size:11.5px;color:var(--n-text-3);text-transform:uppercase;letter-spacing:0.06em">
          Deployment Alias (click to edit inline)
        </span>
        <n-inplace [closable]="true">
          <span nInplaceDisplay style="display:inline-flex;align-items:center;gap:8px">
            <n-icon name="code" size="xs" />
            <span>{{ alias() }}</span>
          </span>
          <div nInplaceContent style="min-width:260px">
            <n-input
              [value]="alias()"
              placeholder="Alias"
              (valueChange)="alias.set($event)"
            />
          </div>
        </n-inplace>
      </div>
    </div>
  `,
})
class InplaceDemo {
  readonly alias = signal('neural-edge-prod.vercel.app');
}

const meta: Meta<NInplace> = {
  title: 'Misc/Inplace',
  component: NInplace,
  decorators: [moduleMetadata({ imports: [NInplace, NIcon, NInput, InplaceDemo] })],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj<NInplace>;

export const Basic: Story = {
  render: () => ({ template: `<n-inplace-demo />` }),
};

export const ActiveEditor: Story = {
  render: () => ({
    template: `
      <div style="padding:18px;border:1px solid var(--n-border-1);border-radius:14px;background:var(--n-surface-1);width:min(440px,90vw)">
        <n-inplace [active]="true" [closable]="true">
          <span nInplaceDisplay>Click to edit workspace name</span>
          <div nInplaceContent style="min-width:240px">
            <n-input value="neural-workspace-eu" placeholder="Workspace" />
          </div>
        </n-inplace>
      </div>
    `,
  }),
};
