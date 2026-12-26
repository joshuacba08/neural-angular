import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import { NButton } from '../button/button.component.js';
import { NIcon } from '../icon/icon.component.js';
import { NButtonGroup } from './button-group.component.js';
import { NEURAL_EXPRESSIVE_SHAPE_LIST } from './expressive-shapes.js';
import { NFloatingToolbar } from './floating-toolbar.component.js';
import { NMorphLoader } from './morph-loader.component.js';
import { NShape } from './shape.component.js';
import { NWavyProgress } from './wavy-progress.component.js';

const meta: Meta<NShape> = {
  title: 'Components/Expressive',
  component: NShape,
  decorators: [
    moduleMetadata({
      imports: [
        NButton,
        NButtonGroup,
        NFloatingToolbar,
        NIcon,
        NMorphLoader,
        NShape,
        NWavyProgress,
      ],
    }),
  ],
};

export default meta;
type Story = StoryObj<NShape>;

export const ShapesGallery: Story = {
  render: () => ({
    props: { shapes: NEURAL_EXPRESSIVE_SHAPE_LIST },
    template: `
      <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:center;padding:12px;">
        @for (item of shapes; track item.name) {
          <div style="display:grid;justify-items:center;gap:8px;">
            <n-shape [shape]="item.name" size="lg" tone="gemini" [interactive]="true" />
            <code style="font-size:12px;opacity:0.78;">{{ item.name }}</code>
          </div>
        }
      </div>
    `,
  }),
};

export const MorphLoaders: Story = {
  render: () => ({
    template: `
      <div style="display:flex;gap:20px;align-items:center;padding:12px;">
        <n-morph-loader size="sm" />
        <n-morph-loader size="md" />
        <n-morph-loader size="lg" />
        <n-morph-loader size="lg" [contained]="false" />
      </div>
    `,
  }),
};

export const WavyProgress: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:18px;width:min(420px,100%);padding:12px;">
        <n-wavy-progress label="Generating answer" [value]="72" tone="gemini" size="md" />
        <n-wavy-progress label="Uploading files" [value]="48" tone="success" size="sm" />
        <n-wavy-progress label="Loading" [indeterminate]="true" tone="primary" size="lg" />
      </div>
    `,
  }),
};

export const ConnectedButtonGroup: Story = {
  render: () => ({
    template: `
      <div style="display:grid;gap:18px;padding:12px;">
        <n-button-group variant="connected">
          <n-button variant="primary" [expressive]="true" [selected]="true">Spatial</n-button>
          <n-button variant="secondary" [expressive]="true">Effects</n-button>
          <n-button variant="secondary" [expressive]="true">Expressive</n-button>
        </n-button-group>

        <n-floating-toolbar tone="vibrant">
          <n-button variant="ghost" [iconOnly]="true" [expressive]="true" ariaLabel="Sparkles">
            <n-icon name="sparkles" size="sm" />
          </n-button>
          <n-button variant="ghost" [iconOnly]="true" [expressive]="true" ariaLabel="Palette">
            <n-icon name="palette" size="sm" />
          </n-button>
          <n-button variant="primary" [expressive]="true">Publish</n-button>
        </n-floating-toolbar>
      </div>
    `,
  }),
};
