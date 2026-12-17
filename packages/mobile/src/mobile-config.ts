import { InjectionToken } from '@angular/core';

/** Options for `provideNeuralMobile()`. */
export interface NeuralMobileConfig {
  /**
   * URL of the first screen. From there, the back button sends the app to the
   * background. Default: `'/'`.
   */
  homeUrl?: string;
}

/** Options of the app. Set them with `provideNeuralMobile()`. */
export const NEURAL_MOBILE_CONFIG = new InjectionToken<NeuralMobileConfig>(
  'NEURAL_MOBILE_CONFIG',
  { providedIn: 'root', factory: () => ({}) },
);
