import { Directive, computed, input } from '@angular/core';

import type { NeuralMotionScheme } from '../theme/theme.types.js';
import {
  NEURAL_MOTION_SCHEMES,
  type NeuralMotionSchemeDefinition,
} from './motion-scheme.js';

/**
 * Scopes a built-in (`'standard' | 'expressive'`) or custom `NeuralMotionSchemeDefinition`
 * to a specific DOM subtree—matching Material 3 Expressive's local `MotionScheme` theming.
 *
 * Works identically on SSR and client via deterministic CSS custom property bindings.
 */
@Directive({
  selector: '[nMotionScope]',
  standalone: true,
  host: {
    '[attr.data-n-motion]': 'resolvedAttr()',
    '[class.n-motion-expressive]': 'isExpressive()',
    '[style.--n-spring-spatial-fast]': 'tokens()["--n-spring-spatial-fast"]',
    '[style.--n-spring-spatial-default]': 'tokens()["--n-spring-spatial-default"]',
    '[style.--n-spring-spatial-slow]': 'tokens()["--n-spring-spatial-slow"]',
    '[style.--n-spring-effects-fast]': 'tokens()["--n-spring-effects-fast"]',
    '[style.--n-spring-effects-default]': 'tokens()["--n-spring-effects-default"]',
    '[style.--n-spring-effects-slow]': 'tokens()["--n-spring-effects-slow"]',
    '[style.--n-duration-spring-fast]': 'tokens()["--n-duration-spring-fast"]',
    '[style.--n-duration-spring-default]': 'tokens()["--n-duration-spring-default"]',
    '[style.--n-duration-spring-slow]': 'tokens()["--n-duration-spring-slow"]',
    '[style.--n-duration-spring-effects-fast]': 'tokens()["--n-duration-spring-effects-fast"]',
    '[style.--n-duration-spring-effects-default]': 'tokens()["--n-duration-spring-effects-default"]',
    '[style.--n-duration-spring-effects-slow]': 'tokens()["--n-duration-spring-effects-slow"]',
    '[style.--n-transition-spatial-fast]': 'tokens()["--n-transition-spatial-fast"]',
    '[style.--n-transition-spatial-default]': 'tokens()["--n-transition-spatial-default"]',
    '[style.--n-transition-spatial-slow]': 'tokens()["--n-transition-spatial-slow"]',
    '[style.--n-transition-effects-fast]': 'tokens()["--n-transition-effects-fast"]',
    '[style.--n-transition-effects-default]': 'tokens()["--n-transition-effects-default"]',
    '[style.--n-transition-effects-slow]': 'tokens()["--n-transition-effects-slow"]',
  },
})
export class NMotionScopeDirective {
  /** Motion scheme preset name or custom `defineNeuralMotionScheme()` definition. */
  readonly nMotionScope = input<
    NeuralMotionScheme | NeuralMotionSchemeDefinition
  >('expressive');

  protected readonly resolvedScheme = computed<NeuralMotionSchemeDefinition>(
    () => {
      const raw = this.nMotionScope();
      if (typeof raw === 'string') {
        return raw === 'standard'
          ? NEURAL_MOTION_SCHEMES.standard
          : NEURAL_MOTION_SCHEMES.expressive;
      }
      return raw;
    },
  );

  protected readonly resolvedAttr = computed(() => this.resolvedScheme().name);
  protected readonly isExpressive = computed(
    () => this.resolvedScheme().base === 'expressive',
  );
  protected readonly tokens = computed(() => this.resolvedScheme().tokens);
}
