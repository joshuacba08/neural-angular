import {
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
} from '@angular/core';

import {
  NEURAL_MOBILE_CONFIG,
  type NeuralMobileConfig,
} from './mobile-config.js';
import { NeuralMobileService } from './mobile.service.js';

/**
 * Connects the app to the phone when it starts. In a browser or on a server it
 * does nothing, so the same configuration works everywhere.
 */
export function provideNeuralMobile(
  config: NeuralMobileConfig = {},
): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: NEURAL_MOBILE_CONFIG, useValue: config },
    provideEnvironmentInitializer(() => {
      inject(NeuralMobileService);
    }),
  ]);
}
