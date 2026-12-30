import {
  type EnvironmentProviders,
  makeEnvironmentProviders,
} from '@angular/core';
import { provideIcons } from '@ng-icons/core';

import { NEURAL_LUCIDE_ICONS } from './neural-icons.js';

export interface NeuralIconsOptions {
  /**
   * More icons, by the name that `<n-icon>` uses for them. Each one is an icon
   * from an ng-icons package, or the code of an SVG of your own.
   */
  readonly extra?: Readonly<Record<string, string>>;
  /**
   * Include the built-in curated Neural icon pack.
   * @default true
   */
  readonly includeDefaults?: boolean;
}

/**
 * Registers the curated Neural icon pack and any extra icons at the application
 * boundary. An extra icon with the name of a built-in one replaces it.
 */
export function provideNeuralIcons(
  options?: NeuralIconsOptions,
): EnvironmentProviders {
  const icons: Record<string, string> = {
    ...((options?.includeDefaults ?? true) ? NEURAL_LUCIDE_ICONS : {}),
    ...options?.extra,
  };

  return makeEnvironmentProviders([
    provideIcons(
      Object.fromEntries(
        Object.entries(icons).map(([name, svg]) => [propertyName(name), svg]),
      ),
    ),
  ]);
}

/** ng-icons looks for `chevron-down` as `chevronDown`. */
function propertyName(name: string): string {
  return name.replace(/[^a-zA-Z0-9]+(.)?/g, (_, next?: string) =>
    next ? next.toUpperCase() : '',
  );
}
