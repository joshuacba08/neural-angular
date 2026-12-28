import { Component, computed, input } from '@angular/core';
import { apiResource, toApiError } from '@neuralangular/angular-api/angular';
import { getProduct } from '../contracts/products.contract';
import { ProductView, type ProductProblem } from './product-view';

@Component({
  selector: 'example-contract-product-page',
  imports: [ProductView],
  template: `
    <example-product-view
      title="Shared contract"
      description="The server and this page use one definition of the operation."
      [base]="base()"
      [mode]="mode()"
      [product]="product.hasValue() ? product.value() : undefined"
      [problem]="problem()"
      (retry)="product.reload()"
    />
  `,
})
export class ContractProductPage {
  readonly id = input.required<string>();
  // From the data of the route: one renders on the server, the other does not.
  readonly base = input.required<string>();
  readonly mode = input.required<string>();
  readonly product = apiResource(getProduct, () => ({
    params: { id: this.id() },
  }));
  readonly problem = computed((): ProductProblem | undefined => {
    const error = toApiError(this.product.error());
    if (!error) return undefined;
    if (error.kind === 'contract') return 'incompatible';
    return error.kind === 'http' && error.status === 404 ? 'missing' : 'failed';
  });
}
