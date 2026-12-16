import {
  type EnvironmentProviders,
  InjectionToken,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';

import { NEURAL_MESSAGES_EN, type NeuralMessages } from './neural-messages.js';

export const NEURAL_MESSAGES = new InjectionToken<NeuralMessages>(
  'NEURAL_MESSAGES',
  { providedIn: 'root', factory: () => NEURAL_MESSAGES_EN },
);

/**
 * Sets the texts of the components. Texts that are left out stay in English.
 * Dates and numbers follow Angular's `LOCALE_ID`.
 */
export function provideNeuralMessages(
  messages: Partial<NeuralMessages>,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: NEURAL_MESSAGES,
      useValue: { ...NEURAL_MESSAGES_EN, ...messages },
    },
  ]);
}

/** Reads the component texts in an injection context. */
export function injectNeuralMessages(): NeuralMessages {
  return inject(NEURAL_MESSAGES);
}
