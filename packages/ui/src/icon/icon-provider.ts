import {
  type EnvironmentProviders,
  makeEnvironmentProviders,
} from '@angular/core';
import {
  type LucideIcon,
  type LucideIconData,
  type LucideIconNode,
  provideLucideIcons,
} from '@lucide/angular';

import { NEURAL_LUCIDE_ICONS } from './neural-icons.js';

export type NeuralIconSource = LucideIcon | LucideIconData;

export interface NeuralIconsOptions {
  /** Additional Lucide icons or custom SVG icon definitions to register. */
  readonly extra?: readonly NeuralIconSource[];
  /**
   * Include the built-in curated Neural icon pack.
   * @default true
   */
  readonly includeDefaults?: boolean;
}

export interface NeuralCustomIconOptions {
  /** Optional alternative names that resolve to the same custom icon. */
  readonly aliases?: readonly string[];
  /** Optional intrinsic icon viewBox size (defaults to 24). */
  readonly size?: number;
}

/** Creates a typed, SSR-safe custom SVG icon definition for `provideNeuralIcons`. */
export function defineNeuralIcon(
  name: string,
  node: readonly LucideIconNode[],
  options?: NeuralCustomIconOptions,
): LucideIconData {
  return {
    name,
    node: [...node],
    ...(options?.size !== undefined ? { size: options.size } : {}),
    ...(options?.aliases?.length ? { aliases: [...options.aliases] } : {}),
  };
}

/**
 * Registers the curated Neural icon pack and any extra Lucide or custom icons
 * at the application boundary.
 */
export function provideNeuralIcons(
  options?: NeuralIconsOptions,
): EnvironmentProviders {
  const includeDefaults = options?.includeDefaults ?? true;
  const icons: NeuralIconSource[] = [
    ...(includeDefaults ? NEURAL_LUCIDE_ICONS : []),
    ...(options?.extra ?? []),
  ];

  return makeEnvironmentProviders([provideLucideIcons(...icons)]);
}
