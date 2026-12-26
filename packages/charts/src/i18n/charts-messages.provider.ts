import {
  type EnvironmentProviders,
  InjectionToken,
  inject,
  makeEnvironmentProviders,
} from '@angular/core';

import { N_CHARTS_MESSAGES_EN, type NChartsMessages } from './charts-messages.js';

/** Texts that the chart components use. */
export const N_CHARTS_MESSAGES = new InjectionToken<NChartsMessages>('N_CHARTS_MESSAGES', {
  providedIn: 'root',
  factory: () => N_CHARTS_MESSAGES_EN,
});

/** Sets the texts of the chart components. Texts that are left out stay in English. */
export function provideNChartsMessages(messages: Partial<NChartsMessages>): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: N_CHARTS_MESSAGES, useValue: { ...N_CHARTS_MESSAGES_EN, ...messages } },
  ]);
}

/** Reads the texts of the charts in an injection context. */
export function injectNChartsMessages(): NChartsMessages {
  return inject(N_CHARTS_MESSAGES);
}
