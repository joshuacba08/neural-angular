import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { mockError, mockResponse } from '@neuralangular/angular-api/testing';
import { createProduct } from '../contracts/create-product.contract';
import { getProduct } from '../contracts/get-product.contract';
import { App } from './app';

const notebook = mockResponse(getProduct, {
  id: '42',
  name: 'Notebook',
  price: 12.5,
});

async function render() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(App);
  const http = TestBed.inject(HttpTestingController);
  const page: HTMLElement = fixture.nativeElement;
  TestBed.tick();
  http.expectOne('/api/products/42').flush(notebook);
  await fixture.whenStable();
  return { fixture, http, page };
}

describe('App', () => {
  it('shows the product', async () => {
    const { page } = await render();
    expect(page.querySelector('#product')?.textContent).toContain('Notebook');
  });

  it('explains a repeated name', async () => {
    const { fixture, http, page } = await render();
    page.querySelector('button')?.click();
    const error = mockError(createProduct, 'product_name_taken');
    http
      .expectOne({ method: 'POST', url: '/api/products' })
      .flush(error.body, error);
    await fixture.whenStable();
    expect(page.querySelector('#message')?.textContent).toContain(
      'already in use',
    );
    http.verify();
  });
});
