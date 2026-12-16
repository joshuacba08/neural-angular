import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NIftaLabel } from './ifta-label.component.js';

const meta: Meta<NIftaLabel> = {
  title: 'Forms/IftaLabel',
  component: NIftaLabel,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NIftaLabel],
    }),
  ],
  args: {
    invalid: false,
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<NIftaLabel>;

export const Playground: Story = {
  render: (args) => ({
    props: { ...args },
    template: `
      <div style="display: grid; gap: 14px; width: 340px;">
        <n-ifta-label [invalid]="invalid" [disabled]="disabled">
          <label for="ifta-service">Service Identifier</label>
          <input id="ifta-service" type="text" value="edge-ssr-gateway" [disabled]="disabled" />
        </n-ifta-label>

        <n-ifta-label>
          <label for="ifta-region">Deployment Region</label>
          <input id="ifta-region" type="text" placeholder="iad1.vercel.app" />
        </n-ifta-label>
      </div>
    `,
  }),
};

export const States: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 14px; width: 340px;">
        <n-ifta-label>
          <label for="ifta-ok">Account Handle</label>
          <input id="ifta-ok" type="text" value="@neural-core" />
        </n-ifta-label>
        <n-ifta-label [invalid]="true">
          <label for="ifta-err">Webhook URL (Invalid)</label>
          <input id="ifta-err" type="text" value="http://localhost:8080" />
        </n-ifta-label>
        <n-ifta-label [disabled]="true">
          <label for="ifta-dis">Immutable Org ID</label>
          <input id="ifta-dis" type="text" value="org_94a28f0c" disabled />
        </n-ifta-label>
      </div>
    `,
  }),
};
