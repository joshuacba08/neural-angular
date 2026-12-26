import { Injectable } from '@angular/core';

/**
 * Application-scoped monotonic ID generator for internal SVG `<defs>`
 * gradients inside Neural Expressive primitives.
 *
 * Scoping to Angular's root injector ensures every SSR render starts from `1`
 * identically to client hydration, preventing cross-request counter drift.
 */
@Injectable({ providedIn: 'root' })
export class NExpressiveIdService {
  private counter = 0;

  next(prefix: string): string {
    this.counter += 1;
    return `${prefix}-${this.counter}`;
  }
}
