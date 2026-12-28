// The document that neural-api writes to src/server/openapi.json.
// See verify-contracts.mjs: an application imports its contracts and
// '@neuralangular/angular-api/openapi' directly.
import * as z from 'zod/mini';
import { createOpenApi } from '../../packages/api/dist/openapi/index.js';
import * as contracts from './verify-contracts.mjs';

export default createOpenApi(Object.values(contracts), {
  info: { title: 'Neural Angular SSR example', version: '1.0.0' },
  securitySchemes: {
    session: { type: 'apiKey', in: 'cookie', name: 'demo_session' },
  },
  toJsonSchema: (schema, io) => z.toJSONSchema(schema, { io }),
});
