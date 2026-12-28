import { Component, computed } from '@angular/core';
import { apiResource, toApiError } from '@neuralangular/angular-api/angular';
import { getAccount } from '../contracts/account.contract';
import { getProduct } from '../contracts/products.contract';
import { RouteShell } from './route-pages';

/** A private read next to a public one, both rendered on the server. */
@Component({
  selector: 'example-ssr-account-page',
  imports: [RouteShell],
  template: `
    <example-route-shell
      title="Your account"
      description="The product travels in the page. The account does not."
      mode="SSR / local API"
      cache="private, no-store"
    >
      @if (account.hasValue()) {
        <p data-testid="account">{{ account.value().reference }}</p>
      } @else if (signedOut()) {
        <p data-testid="account">Sign in to see your account.</p>
      }
      @if (product.hasValue()) {
        <p data-testid="offer">{{ product.value().name }}</p>
      }
    </example-route-shell>
  `,
})
export class SsrAccountPage {
  readonly account = apiResource(getAccount);
  readonly product = apiResource(getProduct, () => ({ params: { id: '42' } }));
  readonly signedOut = computed(() => {
    const error = toApiError(this.account.error());
    return error?.kind === 'http' && error.status === 401;
  });
}
