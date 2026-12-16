import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NTag } from './tag.component.js';

const meta: Meta<NTag> = {
  title: 'Misc/Tag',
  component: NTag,
  decorators: [moduleMetadata({ imports: [NTag] })],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj<NTag>;

export const Severities: Story = {
  render: () => ({
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        <n-tag value="Primary" severity="primary" />
        <n-tag value="Success" severity="success" />
        <n-tag value="Info" severity="info" />
        <n-tag value="Warn" severity="warn" />
        <n-tag value="Danger" severity="danger" />
        <n-tag value="Secondary" severity="secondary" />
        <n-tag value="Contrast" severity="contrast" />
      </div>
    `,
  }),
};

export const RoundedWithIcons: Story = {
  render: () => ({
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        <n-tag value="Edge Ready" severity="primary" icon="zap" [rounded]="true" />
        <n-tag value="Verified" severity="success" icon="circle-check" [rounded]="true" />
        <n-tag value="Rate Limited" severity="warn" icon="alert-circle" [rounded]="true" />
        <n-tag value="Blocked" severity="danger" icon="shield" [rounded]="true" />
      </div>
    `,
  }),
};

export const Playground: Story = {
  args: { value: 'Stable', severity: 'success' },
};
