import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NIcon } from '../icon/icon.component.js';
import { NInput } from '../input/input.component.js';
import { NInputGroupAddon } from './input-group-addon.component.js';
import { NInputGroup } from './input-group.component.js';

const meta: Meta<NInputGroup> = {
  title: 'Forms/InputGroup',
  component: NInputGroup,
  tags: ['!autodocs'],
  decorators: [
    moduleMetadata({
      imports: [NInputGroup, NInputGroupAddon, NInput, NButton, NIcon],
    }),
  ],
};

export default meta;
type Story = StoryObj<NInputGroup>;

export const Playground: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 14px; width: 420px;">
        <n-input-group>
          <n-input-group-addon>https://</n-input-group-addon>
          <n-input placeholder="edge.neuralangular.dev" />
          <n-input-group-addon>.app</n-input-group-addon>
        </n-input-group>

        <n-input-group>
          <n-input-group-addon>
            <n-icon name="at-sign" size="sm" aria-hidden="true" />
          </n-input-group-addon>
          <n-input placeholder="Workspace handle" value="neural-ops" />
          <n-button variant="primary">Verify</n-button>
        </n-input-group>
      </div>
    `,
  }),
};

export const Basic: Story = {
  render: Playground.render,
};
