import { applicationConfig, type Preview } from '@storybook/angular';

import {
  provideNeuralIcons,
  provideNeuralOverlay,
  provideNeuralTheme,
} from '../src/index.js';
import { neuralTheme } from './theme.js';

const preview: Preview = {
  decorators: [
    (story, context) =>
      applicationConfig({
        providers: [
          provideNeuralTheme({
            defaultTheme: context.globals['theme'] === 'light' ? 'light' : 'dark',
            storage: false,
          }),
          provideNeuralIcons(),
          provideNeuralOverlay(),
        ],
      })(story, context),
  ],
  initialGlobals: { theme: 'dark' },
  globalTypes: {
    theme: {
      description: 'Neural theme',
      toolbar: {
        title: 'Theme',
        icon: 'contrast',
        items: ['dark', 'light'],
        dynamicTitle: true,
      },
    },
  },
  parameters: {
    viewMode: 'docs',
    backgrounds: {
      default: 'neural dark',
      values: [
        { name: 'neural dark', value: '#06060e' },
        { name: 'surface', value: '#0f0f1c' },
        { name: 'light', value: '#f7f8fb' },
      ],
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      // 'todo' surfaces violations in the a11y panel without failing the build.
      // Promote to 'error' once components are audited.
      test: 'todo',
    },
    docs: {
      // Keep autodocs pages on the dark Neural theme, cohesive with components.
      theme: neuralTheme,
    },
    options: {
      storySort: {
        order: [
          'Getting Started',
          [
            'Ecosystem & SSR',
            'Installation',
            'Configuration',
            'Reactive Forms',
            'Playground',
          ],
          'Foundation',
          'Components',
          'Forms',
          'Overlay',
          [
            'Bottom Sheet',
            'Confirm Dialog',
            'Confirm Popup',
            'Dialog',
            'Drawer',
            'Dynamic Dialog',
            'Popover',
            'Tooltip',
          ],
          'Messages',
          ['Message', 'Toast'],
          'Panel',
          [
            'Accordion',
            'Card',
            'Divider',
            'Fieldset',
            'Panel',
            'Scroll Area',
            'Splitter',
            'Stepper',
            'Tabs',
            'Toolbar',
          ],
          'Menu',
          [
            'App Bar',
            'Bottom Nav',
            'Breadcrumb',
            'Command Palette',
            'Context Menu',
            'Dock',
            'Mega Menu',
            'Menu',
            'Menubar',
            'Sidebar',
            'Tiered Menu',
          ],
          'Misc',
          [
            'Animate On Scroll',
            'AutoFocus',
            'Bind',
            'BlockUI',
            'ClassNames',
            'Fluid',
            'Focus Trap',
            'Inplace',
            'MeterGroup',
            'Ripple',
            'ScrollTop',
            'StyleClass',
            'Tag',
            'Terminal',
          ],
          'App Patterns',
          [
            'AI Pipeline',
            'Image Compare',
            'Job Card',
            'Dropzone',
            'Metrics',
            'Timeline',
            'Split View',
          ],
          '*',
        ],
      },
    },
    layout: 'centered',
  },
  // Generate an autodocs page for every component story by default.
  tags: ['autodocs'],
};

export default preview;
