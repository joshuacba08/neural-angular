import {
  type EnvironmentProviders,
  InjectionToken,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';

import { N_FLOW_MESSAGES_EN, type NFlowMessages } from './flow-messages.js';

/** Texts that the flow components use. */
export const N_FLOW_MESSAGES = new InjectionToken<NFlowMessages>(
  'N_FLOW_MESSAGES',
  { providedIn: 'root', factory: () => N_FLOW_MESSAGES_EN },
);

/**
 * Sets the texts of the flow components. Texts that are left out stay in
 * English.
 */
export function provideNFlowMessages(
  messages: Partial<NFlowMessages>,
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: N_FLOW_MESSAGES,
      useValue: { ...N_FLOW_MESSAGES_EN, ...messages },
    },
  ]);
}

/** Reads the flow texts in an injection context. */
export function injectNFlowMessages(): NFlowMessages {
  // A store made with a bare injector, such as in a test, has no root providers.
  return inject(N_FLOW_MESSAGES, { optional: true }) ?? N_FLOW_MESSAGES_EN;
}
