import { inject, Service, signal } from '@angular/core';
import { type CanActivateFn, RedirectCommand, Router } from '@angular/router';

@Service()
export class Session {
  readonly user = signal<{ name: string } | undefined>(undefined);
}

// #region solution
export const signedIn: CanActivateFn = (_route, state) => {
  if (inject(Session).user()) return true;

  const signIn = inject(Router).createUrlTree(['/sign-in'], {
    queryParams: { returnTo: state.url },
  });
  return new RedirectCommand(signIn, { replaceUrl: true });
};
// #endregion
