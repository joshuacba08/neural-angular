import { InjectionToken, type EnvironmentProviders } from '@angular/core';
import type { NeuralChartsConfig } from './types.js';
export declare const NEURAL_CHARTS_DEFAULT_CONFIG: NeuralChartsConfig;
export declare const NEURAL_CHARTS_CONFIG: InjectionToken<NeuralChartsConfig>;
/**
 * Configures global defaults for all `<n-chart>` instances in an Angular application.
 */
export declare function provideNeuralCharts(config?: Partial<NeuralChartsConfig>): EnvironmentProviders;
//# sourceMappingURL=provide-charts.d.ts.map