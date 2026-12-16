import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { NButton } from '../button/button.component.js';
import { NInput } from '../input/input.component.js';
import { NFluid } from './fluid.component.js';

const meta: Meta<NFluid> = {
  title: 'Misc/Fluid',
  component: NFluid,
  decorators: [moduleMetadata({ imports: [NFluid, NInput, NButton] })],
  tags: ['!autodocs'],
};
export default meta;
type Story = StoryObj<NFluid>;

export const Basic: Story = {
  render: () => ({
    template: `
      <div style="width:min(460px,90vw);padding:20px;border:1px solid var(--n-border-1);border-radius:16px;background:var(--n-surface-1)">
        <n-fluid>
          <n-input label="Project Name" value="neural-commerce" />
          <n-input label="Canonical Domain" value="https://store.example" />
          <n-button variant="primary">Save Fluid Form</n-button>
        </n-fluid>
      </div>
    `,
  }),
};
