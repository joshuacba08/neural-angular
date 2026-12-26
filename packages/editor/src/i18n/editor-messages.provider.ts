import {
  type EnvironmentProviders,
  InjectionToken,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';

import { N_EDITOR_MESSAGES_EN, type NEditorMessages } from './editor-messages.js';

/** Texts that the editor components use. */
export const N_EDITOR_MESSAGES = new InjectionToken<NEditorMessages>('N_EDITOR_MESSAGES', {
  providedIn: 'root',
  factory: () => N_EDITOR_MESSAGES_EN,
});

/** Sets the texts of the editor. Texts that are left out stay in English. */
export function provideNEditorMessages(messages: Partial<NEditorMessages>): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: N_EDITOR_MESSAGES, useValue: { ...N_EDITOR_MESSAGES_EN, ...messages } },
  ]);
}

/** Reads the texts of the editor in an injection context. */
export function injectNEditorMessages(): NEditorMessages {
  return inject(N_EDITOR_MESSAGES);
}
