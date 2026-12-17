import { InjectionToken, type EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';

import type { NeuralChartsConfig } from './types.js';

export const NEURAL_CHARTS_DEFAULT_CONFIG: NeuralChartsConfig = {
  renderer: 'svg',
  theme: 'auto',
  palette: 'neural',
  animations: true,
};

export const NEURAL_CHARTS_CONFIG = new InjectionToken<NeuralChartsConfig>(
  'NEURAL_CHARTS_CONFIG',
  {
    providedIn: 'root',
    factory: () => NEURAL_CHARTS_DEFAULT_CONFIG,
  },
);

/**
 * Configures global defaults for all `<n-chart>` instances in an Angular application.
 */
export function provideNeuralCharts(
  config: Partial<NeuralChartsConfig> = {},
): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: NEURAL_CHARTS_CONFIG,
      useValue: {
        ...NEURAL_CHARTS_DEFAULT_CONFIG,
        ...config,
      },
    },
  ]);
}
