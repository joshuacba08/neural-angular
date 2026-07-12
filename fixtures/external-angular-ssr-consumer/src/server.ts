import { createRequestHandler } from '@angular/ssr';

export default createRequestHandler(
  () => new Response('External Neural Angular SSR fixture'),
);
