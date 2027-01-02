import {
  type EnvironmentProviders,
  InjectionToken,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';

import {
  N_SCHEDULER_MESSAGES_EN,
  type NSchedulerMessages,
} from './scheduler-messages.js';

/** Texts that the scheduler uses. */
export const N_SCHEDULER_MESSAGES = new InjectionToken<NSchedulerMessages>(
  'N_SCHEDULER_MESSAGES',
  { providedIn: 'root', factory: () => N_SCHEDULER_MESSAGES_EN },
);

/**
 * Sets the texts of the scheduler. Texts that are left out stay in English.
 */
export function provideNSchedulerMessages(
  messages: Partial<NSchedulerMessages>,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: N_SCHEDULER_MESSAGES,
      useValue: { ...N_SCHEDULER_MESSAGES_EN, ...messages },
    },
  ]);
}

/** Reads the scheduler texts in an injection context. */
export function injectNSchedulerMessages(): NSchedulerMessages {
  return inject(N_SCHEDULER_MESSAGES);
}
