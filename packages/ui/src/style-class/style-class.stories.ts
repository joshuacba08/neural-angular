import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NStyleClassDirective } from './style-class.directive.js';

const meta: Meta<NStyleClassDirective> = {
  title: 'Misc/StyleClass',
  component: NStyleClassDirective,
  decorators: [moduleMetadata({ imports: [NStyleClassDirective, NButton] })],
  tags: ['!autodocs'],
};

export default meta;
type Story = StoryObj<NStyleClassDirective>;

export const ToggleAndAnimate: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:14px;width:min(460px,90vw)">
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <n-button
            variant="primary"
            size="sm"
            nStyleClass="#styleclass-panel"
            enterActiveClass="n-anim-scale-in"
            leaveActiveClass="n-anim-scale-out"
            [hideOnEscape]="true"
          >
            Toggle Animated Panel
          </n-button>
          <n-button
            variant="secondary"
            size="sm"
            nStyleClass="#styleclass-panel"
            toggleClass="n-hover-lift"
          >
            Toggle Lift Utility
          </n-button>
        </div>

        <div
          id="styleclass-panel"
          style="padding:18px;border:1px solid var(--n-border-2);border-radius:14px;background:var(--n-surface-1);color:var(--n-text-2);font-size:13px;line-height:1.6"
        >
          <strong style="display:block;color:var(--n-text-1);margin-bottom:4px">
            Declarative StyleClass Target
          </strong>
          Toggles enter/leave motion classes or arbitrary utility classes on any relative (@next, @parent) or CSS selector target without writing component state.
        </div>
      </div>
    `,
  }),
};
