import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NFloatLabel } from './float-label.component.js';

const meta: Meta<NFloatLabel> = {
  title: 'Forms/FloatLabel',
  component: NFloatLabel,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NFloatLabel],
    }),
  ],
};

export default meta;
type Story = StoryObj<NFloatLabel>;

export const Playground: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 320px;">
        <n-float-label>
          <input id="fl-project" type="text" placeholder=" " value="neural-angular" />
          <label for="fl-project">Workspace Slug</label>
        </n-float-label>
        <n-float-label>
          <input id="fl-api" type="text" placeholder=" " />
          <label for="fl-api">API Endpoint</label>
        </n-float-label>
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};
