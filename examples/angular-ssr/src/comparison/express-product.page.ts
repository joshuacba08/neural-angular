import { HttpErrorResponse, httpResource } from '@angular/common/http';
import { Component, computed, input } from '@angular/core';
import { ProductView, type ProductProblem } from '../app/product-view';
import { productSchema } from './express-product.schema';

@Component({
  selector: 'example-express-product-page',
  imports: [ProductView],
  template: `
    <example-product-view
      title="Handwritten Express"
      description="The same page and rules without the API package."
      base="/express/products"
      [product]="product.hasValue() ? product.value() : undefined"
      [problem]="problem()"
      (retry)="product.reload()"
    />
  `,
})
export class ExpressProductPage {
  readonly id = input.required<string>();
  readonly product = httpResource(
    () => `/api/express/products/${encodeURIComponent(this.id())}`,
    { parse: (value) => productSchema.parse(value) },
  );
  readonly problem = computed((): ProductProblem | undefined => {
    const error = this.product.error();
    if (!error) return undefined;
    if (!(error instanceof HttpErrorResponse)) return 'incompatible';
    // A 2xx error means that the body was not JSON.
    if (error.status >= 200 && error.status < 300) return 'incompatible';
    return error.status === 404 ? 'missing' : 'failed';
  });
}
