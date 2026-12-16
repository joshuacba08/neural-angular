import { Component, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { NButton } from '../button/button.component.js';
import { NBlockUI } from './block-ui.component.js';

@Component({
  selector: 'n-block-ui-demo',
  standalone: true,
  imports: [NBlockUI, NButton],
  template: `
    <div style="display:grid;gap:12px;width:min(480px,90vw)">
      <div style="display:flex;gap:8px">
        <n-button variant="primary" size="sm" (click)="blocked.set(true)">Block panel</n-button>
        <n-button variant="secondary" size="sm" (click)="blocked.set(false)">Unblock</n-button>
      </div>
      <n-block-ui [blocked]="blocked()" label="Verifying 14 canary checks…">
        <div style="padding:22px;border:1px solid var(--n-border-1);border-radius:14px;background:var(--n-surface-1)">
          <strong style="font-size:14px">Production Release Manifest</strong>
          <p style="margin:8px 0 0;font-size:13px;color:var(--n-text-2);line-height:1.6">
            While blocked, underlying buttons and inputs are marked inert and shielded by a translucent frosted mask.
          </p>
        </div>
      </n-block-ui>
    </div>
  `,
})
class BlockUIDemo {
  readonly blocked = signal(true);
}

const meta: Meta<NBlockUI> = {
  title: 'Misc/BlockUI',
  component: NBlockUI,
  decorators: [moduleMetadata({ imports: [NBlockUI, NButton, BlockUIDemo] })],
  tags: ['!autodocs'],
};
export default meta;
type Story = StoryObj<NBlockUI>;

export const Basic: Story = {
  render: () => ({ template: `<n-block-ui-demo />` }),
};

export const Playground: Story = {
  args: { blocked: true, label: 'Saving changes' },
  render: (args) => ({
    props: args,
    template: `
      <n-block-ui [blocked]="blocked" [label]="label">
        <p style="margin:0;padding:48px;color:var(--n-text-1)">Project settings</p>
      </n-block-ui>
    `,
  }),
};
