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

export const States: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 16px; width: 320px;">
        <n-float-label>
          <textarea id="fl-notes" rows="3" placeholder="What changed in this release?"></textarea>
          <label for="fl-notes">Release notes</label>
        </n-float-label>
        <n-float-label>
          <input id="fl-invalid" type="text" placeholder=" " value="my shop.com" aria-invalid="true" />
          <label for="fl-invalid">Domain</label>
        </n-float-label>
        <n-float-label>
          <input id="fl-disabled" type="text" placeholder=" " value="org_94a28f0c" disabled />
          <label for="fl-disabled">Organization ID</label>
        </n-float-label>
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};
