import { InjectionToken, type EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';

import { DEFAULT_NEURAL_MENTIONS } from './extensions/mention.extension.js';
import type { NeuralEditorConfig } from './types.js';

export const NEURAL_EDITOR_DEFAULT_CONFIG: NeuralEditorConfig = {
  mode: 'typora',
  theme: 'auto',
  contentWidth: 'standard',
  placeholder: 'Type "/ai" for AI, "/" for blocks, "@" to mention, or write Markdown…',
  focusMode: false,
  typewriterMode: false,
  showOutline: true,
  showStatusBar: true,
  showBlockHandle: true,
  mentions: DEFAULT_NEURAL_MENTIONS,
  extensions: [],
  slashCommands: [],
};

export const NEURAL_EDITOR_CONFIG = new InjectionToken<NeuralEditorConfig>(
  'NEURAL_EDITOR_CONFIG',
  {
    providedIn: 'root',
    factory: () => NEURAL_EDITOR_DEFAULT_CONFIG,
  },
);

/**
 * Configures global defaults, custom image upload hooks, mention directories,
 * extra ProseMirror/Tiptap extensions, and custom slash commands for all
 * `<n-editor>` and `<n-editor-root>` instances.
 */
export function provideNeuralEditor(
  config: Partial<NeuralEditorConfig> = {},
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: NEURAL_EDITOR_CONFIG,
      useValue: {
        ...NEURAL_EDITOR_DEFAULT_CONFIG,
        ...config,
      },
    },
  ]);
}
