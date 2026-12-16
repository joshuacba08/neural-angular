import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { NInput } from '../input/input.component.js';
import { NAutoFocusDirective } from './auto-focus.directive.js';

const meta: Meta<NAutoFocusDirective> = {
  title: 'Misc/AutoFocus',
  component: NAutoFocusDirective,
  decorators: [moduleMetadata({ imports: [NAutoFocusDirective, NInput] })],
  tags: ['!autodocs'],
};
export default meta;
type Story = StoryObj<NAutoFocusDirective>;

export const Basic: Story = {
  render: () => ({
    template: `
      <div style="width:min(380px,90vw);padding:18px;border-radius:14px;border:1px solid var(--n-border-1);background:var(--n-surface-1)">
        <n-input [nAutoFocus]="true" label="Deployment Token" placeholder="Automatically focused via afterNextRender" />
      </div>
    `,
  }),
};
