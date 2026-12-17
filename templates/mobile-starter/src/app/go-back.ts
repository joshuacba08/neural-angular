import { Location } from '@angular/common';
import { inject } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Returns a function that goes to the previous screen, or to the given URL if
 * the app opened on this one.
 */
export function injectGoBack(): (fallbackUrl: string) => void {
  const location = inject(Location);
  const router = inject(Router);
  return (fallbackUrl) => {
    // The first navigation has the ID 1: before it there is nothing to go to.
    const state = location.getState() as { navigationId?: number } | null;
    if ((state?.navigationId ?? 1) > 1) {
      location.back();
    } else {
      void router.navigateByUrl(fallbackUrl, { replaceUrl: true });
    }
  };
}
