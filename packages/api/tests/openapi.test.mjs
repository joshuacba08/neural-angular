import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { defineEndpoint } from '@neuralangular/angular-api';
import { createOpenApi } from '@neuralangular/angular-api/openapi';
import {
  defineHandler,
  defineProtectedHandler,
} from '@neuralangular/angular-api/server';
import { Validator } from '@seriousme/openapi-schema-validator';
import Ajv2020 from 'ajv/dist/2020.js';
import * as classic from 'zod';
import * as z from 'zod/mini';

const info = { title: 'Shop', version: '1.0.0' };
const toJsonSchema = (schema, io) => z.toJSONSchema(schema, { io });
const create = (endpoints, options) =>
  createOpenApi(endpoints, { info, toJsonSchema, ...options });

/** Checks the document with the official OpenAPI 3.1 schema. */
async function assertValid(document) {
  const result = await new Validator().validate(structuredClone(document));
  assert.equal(result.valid, true, JSON.stringify(result.errors, null, 2));
}
/** An independent JSON Schema validator for one schema of the document. */
function checker(document, schema) {
  const ajv = new Ajv2020({ strict: false, validateFormats: false });
  // The same place that the references name.
  const validate = ajv.compile({ ...schema, components: document.components });
  return (value) => validate(value);
}
const json = ({ content }) => content['application/json'].schema;

const product = z.strictObject({
  id: z.string(),
  name: z.string(),
  price: z.number().check(z.nonnegative()),
});
const getProduct = defineEndpoint({
  id: 'products.get',
  method: 'GET',
  path: '/api/products/:id',
  params: z.strictObject({ id: z.string().check(z.minLength(2)) }),
  response: product,
});
const searchProducts = defineEndpoint({
  id: 'products.search',
  method: 'GET',
  path: '/api/products',
  query: {
    schema: z.strictObject({
      text: z.string(),
      sort: z.optional(z.enum(['name', 'price'])),
      tag: z.optional(z.array(z.string())),
    }),
    fields: { text: 'one', sort: 'one', tag: 'many' },
  },
  response: z.array(product),
});
const createProduct = defineEndpoint({
  id: 'products.create',
  method: 'POST',
  path: '/api/products',
  body: z.strictObject({ name: z.string().check(z.maxLength(5)) }),
  status: 201,
  response: product,
  errors: { name_taken: 409, limit_reached: 409, not_allowed: 403 },
});
const removeProduct = defineEndpoint({
  id: 'products.remove',
  method: 'DELETE',
  path: '/api/products/:product',
  params: z.strictObject({ product: z.string() }),
  protected: true,
  status: 204,
});
const all = [removeProduct, searchProducts, getProduct, createProduct];
const session = { type: 'apiKey', in: 'cookie', name: 'session' };

describe('createOpenApi', () => {
  test('describes every part of the contracts in a valid document', async () => {
    const { document, problems } = create(all, {
      securitySchemes: { session },
      servers: [{ url: 'https://shop.example' }],
    });
    assert.deepEqual(problems, []);
    await assertValid(document);
    assert.deepEqual(Object.keys(document.paths), [
      '/api/products',
      '/api/products/{id}',
    ]);
    const item = document.paths['/api/products/{id}'];
    const list = document.paths['/api/products'];

    assert.equal(item.get.operationId, 'products.get');
    assert.deepEqual(item.get.parameters, [
      {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string', minLength: 2 },
      },
    ]);
    // The same URL has one name for its parameter.
    assert.deepEqual(
      item.delete.parameters.map(({ name }) => name),
      ['id'],
    );
    assert.deepEqual(list.get.parameters, [
      { name: 'text', in: 'query', required: true, schema: { type: 'string' } },
      {
        name: 'sort',
        in: 'query',
        schema: { type: 'string', enum: ['name', 'price'] },
      },
      {
        name: 'tag',
        in: 'query',
        schema: { type: 'array', items: { type: 'string' } },
      },
    ]);
    assert.equal(list.post.requestBody.required, true);
    assert.deepEqual(json(list.post.requestBody), {
      type: 'object',
      properties: { name: { type: 'string', maxLength: 5 } },
      required: ['name'],
      additionalProperties: false,
    });
    assert.deepEqual(Object.keys(list.post.responses), [
      '201',
      '400',
      '403',
      '409',
      'default',
    ]);
    assert.deepEqual(
      json(list.post.responses[409]).allOf[1].properties.error.properties.code,
      { enum: ['limit_reached', 'name_taken'] },
    );
    // The server uses 403 for other codes too, so the list would be wrong.
    assert.deepEqual(json(list.post.responses[403]), {
      $ref: '#/components/schemas/Error',
    });
    assert.match(list.post.responses[403].description, /not_allowed/);
    assert.equal(item.delete.responses[204].content, undefined);
    assert.ok(item.delete.responses[401]);
    assert.deepEqual(item.delete.security, [{ session: [] }]);
    assert.equal(item.get.security, undefined);
    assert.equal(item.get.responses[401], undefined);
  });

  test('does not depend on the order and changes nothing', () => {
    const before = JSON.stringify(all);
    assert.equal(
      JSON.stringify(create(all)),
      JSON.stringify(create([...all].reverse())),
    );
    assert.equal(JSON.stringify(all), before);
  });

  test('agrees with what the server accepts and answers', async () => {
    const value = { id: '42', name: 'Lamp', price: 2 };
    const { document } = create(all, { securitySchemes: { session } });
    const { get, post } = document.paths['/api/products'];
    const item = document.paths['/api/products/{id}'];
    const url = 'http://localhost/api/products';

    const creating = defineHandler(createProduct, {
      handler: ({ body, error }) => {
        if (body.name === 'taken') throw error('name_taken', 'Taken.');
        return value;
      },
    });
    const accepts = checker(document, json(post.requestBody));
    for (const [body, status] of [
      [{ name: 'Lamp' }, 201],
      [{ name: 'taken' }, 409],
      [{ name: 'Too long' }, 400],
      [{ name: 1 }, 400],
      [{ name: 'Lamp', extra: 1 }, 400],
      [{}, 400],
    ]) {
      const response = await creating.fetch(
        new Request(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }),
      );
      assert.equal(response.status, status);
      assert.equal(accepts(body), status !== 400);
      const answer = await response.json();
      const described = checker(document, json(post.responses[status]));
      assert.ok(described(answer), JSON.stringify(answer));
      assert.ok(!described({ ...answer, error: 1, price: 'x' }));
    }
    const described = checker(document, json(get.responses[200]));
    assert.ok(described([value]));
    assert.ok(!described([{ ...value, price: -1 }]));

    const removing = defineProtectedHandler(removeProduct, {
      authenticate: () => null,
      authorize: () => true,
      handler: () => undefined,
    });
    const denied = await removing.fetch(
      new Request(`${url}/42`, { method: 'DELETE' }),
    );
    assert.equal(denied.status, 401);
    assert.ok(
      checker(document, json(item.delete.responses[401]))(await denied.json()),
    );
    // 409 lists its codes, so another one does not match.
    const conflict = checker(document, json(post.responses[409]));
    const error = { code: 'other', message: '' };
    assert.ok(!conflict({ error, requestId: '1' }));
  });

  test('keeps the references of recursive and named schemas', async () => {
    const node = z.strictObject({
      name: z.string(),
      get children() {
        return z.array(node);
      },
    });
    const registry = z.registry();
    const named = z
      .strictObject({ text: z.string(), node, default: node })
      .register(registry, {
        id: 'My/Node ~1',
      });
    const { document, problems } = create(
      [
        defineEndpoint({
          id: 'tree get',
          method: 'GET',
          path: '/tree',
          response: node,
        }),
        defineEndpoint({
          id: 'tree/set',
          method: 'PUT',
          path: '/tree',
          body: z.strictObject({ item: named, last: z.array(named) }),
          response: z.string(),
        }),
      ],
      {
        toJsonSchema: (schema, io) =>
          z.toJSONSchema(schema, { io, metadata: registry }),
      },
    );
    assert.deepEqual(problems, []);
    await assertValid(document);
    const { get, put } = document.paths['/tree'];
    const leaf = { name: 'a', children: [] };
    const tree = checker(document, json(get.responses[200]));
    assert.ok(tree({ name: 'b', children: [leaf] }));
    assert.ok(!tree({ name: 'b', children: [{ name: 1, children: [] }] }));
    const body = checker(document, json(put.requestBody));
    const item = { text: 'a', node: leaf, default: leaf };
    assert.ok(body({ item, last: [item] }));
    assert.ok(!body({ item, last: [{ ...item, node: { name: 'b' } }] }));
    assert.ok(!body({ item: { ...item, default: 1 }, last: [] }));

    // As data or as a name, it is an ordinary field. The OpenAPI validator
    // does not know that.
    const data = { $ref: '#not-a-reference' };
    const other = create([
      defineEndpoint({
        id: 'data',
        method: 'GET',
        path: '/data',
        response: z._default(z.strictObject({ $ref: z.string() }), data),
      }),
    ]);
    assert.deepEqual(other.problems, []);
    const described = json(other.document.paths['/data'].get.responses[200]);
    assert.deepEqual(described.default, data);
    assert.deepEqual(described.properties, { $ref: { type: 'string' } });
  });

  test('names the operation and field of what it cannot describe', async () => {
    const secret = 'internal detail';
    const text = z.string();
    const { document, problems } = create([
      defineEndpoint({
        id: 'orders.create',
        method: 'POST',
        path: '/orders/:id',
        params: z.pipe(
          z.strictObject({ id: text }),
          z.transform((value) => value),
        ),
        query: {
          schema: z.strictObject({
            page: z.pipe(text, z.transform(Number)),
          }),
          fields: { page: 'one' },
        },
        body: z.strictObject({
          code: text.check(z.refine((value) => value !== secret, secret)),
          items: z.array(z.strictObject({ name: text.check(z.trim()) })),
          mode: z.catch(text, 'a'),
          later: z.lazy(() => text.check(z.refine(() => true))),
        }),
        response: z.custom((value) => value !== secret),
      }),
      defineEndpoint({
        id: 'orders.date',
        method: 'PUT',
        path: '/orders',
        body: z.date(),
        protected: true,
        status: 204,
      }),
    ]);
    await assertValid(document);
    assert.deepEqual(
      problems.map(({ id, at, reason }) => `${id} ${at}: ${reason}`),
      [
        'orders.create params: only one side of a transform is described',
        'orders.create query.page: only one side of a transform is described',
        'orders.create body.code: a custom check is not described',
        'orders.create body.items[].name: a change before the checks, such as a trim, is not described',
        'orders.create body.mode: invalid values are accepted and replaced, which is not described',
        'orders.create body.later: a custom check is not described',
        'orders.create response: Custom types cannot be represented in JSON Schema',
        'orders.date body: Date cannot be represented in JSON Schema',
        'orders.date security: how to identify the caller needs securitySchemes',
      ],
    );
    // No schema is better than a wrong one.
    const { post } = document.paths['/orders/{id}'];
    assert.deepEqual(post.responses[200].content, { 'application/json': {} });
    assert.match(post.responses[200].description, /cannot be described/);
    const { put } = document.paths['/orders'];
    assert.deepEqual(put.requestBody.content, { 'application/json': {} });
    assert.match(put.requestBody.description, /cannot be described/);
    assert.equal(put.security, undefined);
    assert.ok(!JSON.stringify(document).includes(secret));
  });

  test('falls back to what the contract says about its parameters', () => {
    const schema = z.strictObject({ a: z.string(), b: z.string() });
    const endpoint = defineEndpoint({
      id: 'pair',
      method: 'GET',
      path: '/:a/:b',
      params: schema,
      query: {
        schema: z.object({ tag: z.array(z.string()) }),
        fields: { tag: 'many' },
      },
      response: z.string(),
    });
    const run = (json) => {
      const { document, problems } = create([endpoint], {
        toJsonSchema: (value, io) =>
          io === 'input' ? json(value) : { type: 'string' },
      });
      return {
        schemas: document.paths['/{a}/{b}'].get.parameters.map((p) => p.schema),
        problems: problems.map(({ at, reason }) => `${at}: ${reason}`),
      };
    };
    const text = { type: 'string' };
    assert.deepEqual(
      run(() => ({ anyOf: [] })),
      {
        schemas: [text, text, { type: 'array', items: text }],
        problems: [
          'params: it is not one object with named fields',
          'query: it is not one object with named fields',
        ],
      },
    );
    assert.deepEqual(
      run((value) => ({ ...toJsonSchema(value, 'input'), minProperties: 1 }))
        .problems,
      [
        'params: rules between fields are not described: minProperties',
        'query: rules between fields are not described: minProperties',
      ],
    );
    for (const $ref of ['https://example.com/schema', '#name', '#/$defs/no']) {
      assert.match(run(() => ({ $ref })).problems[0], /is outside its schema/);
    }
  });

  test('looks inside a lazy schema that was not resolved yet', () => {
    const response = z.lazy(() => z.string().check(z.refine(() => true)));
    const { problems } = create(
      [defineEndpoint({ id: 'a', method: 'GET', path: '/a', response })],
      { toJsonSchema: () => ({ type: 'string' }) },
    );
    assert.match(problems[0].reason, /custom check/);
  });

  test('an optional body is not required, and HEAD has no content', () => {
    const { document } = create([
      defineEndpoint({
        id: 'a',
        method: 'POST',
        path: '/a',
        body: z.optional(z.string()),
        status: 204,
      }),
      defineEndpoint({
        id: 'b',
        method: 'HEAD',
        path: '/a',
        response: z.string(),
      }),
    ]);
    const { post, head } = document.paths['/a'];
    assert.equal(post.requestBody.required, false);
    assert.equal(head.responses[200].content, undefined);
  });

  test('uses the converter of the schema, and explains a missing one', () => {
    const define = (response) =>
      defineEndpoint({ id: 'ping', method: 'GET', path: '/ping', response });
    const { document } = createOpenApi([define(classic.string().min(3))], {
      info,
    });
    assert.deepEqual(json(document.paths['/ping'].get.responses[200]), {
      type: 'string',
      minLength: 3,
    });
    assert.throws(
      () => createOpenApi([define(z.string())], { info }),
      /^Error: ping: .*Pass toJsonSchema/,
    );
    assert.throws(
      () => create([getProduct, getProduct]),
      /both use the ID products\.get/,
    );
  });
});

const bin = fileURLToPath(
  new URL('../dist/cli/neural-api.js', import.meta.url),
);
const temp = fileURLToPath(new URL('../tmp/', import.meta.url));

test('neural-api --openapi writes and checks a document of the routes', async (t) => {
  mkdirSync(temp, { recursive: true });
  const root = mkdtempSync(join(temp, 'openapi-'));
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 5 }));
  const write = (name, content) => writeFileSync(join(root, name), content);
  const run = async (...args) => {
    const child = spawn(process.execPath, [bin, ...args], { cwd: root });
    let output = '';
    child.stdout.on('data', (chunk) => (output += chunk));
    child.stderr.on('data', (chunk) => (output += chunk));
    const code = await new Promise((done) => child.on('close', done));
    return { code, output };
  };
  mkdirSync(join(root, 'src/server'), { recursive: true });
  write(
    'tsconfig.app.json',
    JSON.stringify({
      compilerOptions: {
        strict: true,
        module: 'preserve',
        target: 'ES2022',
        skipLibCheck: true,
        types: [],
      },
      include: ['src/**/*.ts'],
    }),
  );
  const contract = (
    path,
  ) => `import { defineEndpoint } from '@neuralangular/angular-api';
import * as z from 'zod/mini';
const text: z.ZodMiniString = z.string();
export const read = defineEndpoint({ id: 'read', method: 'GET', path: '${path}', response: text.check(z.refine(() => true)), params: z.strictObject({ key: text }) });
export const extra = defineEndpoint({ id: 'extra', method: 'GET', path: '/extra', response: text });
`;
  write('src/read.contract.ts', contract('/read/:key'));
  write(
    'src/server/read.api.ts',
    `import { defineHandler } from '@neuralangular/angular-api/server';
import { read } from '../read.contract';
throw new Error('a route was executed');
export const route = defineHandler(read, { handler: () => 'ok' });
`,
  );
  const document = (
    list,
  ) => `import { createOpenApi } from '@neuralangular/angular-api/openapi';
import * as z from 'zod/mini';
import { read, extra } from './read.contract';
export default createOpenApi([${list}], {
  info: { title: 'Test', version: '1' },
  toJsonSchema: (schema, io) => z.toJSONSchema(schema, { io }),
});
`;
  write('src/openapi.ts', document('read'));
  const file = join(root, 'src/server/openapi.json');
  const option = ['--openapi', 'src/openapi.ts'];

  const first = await run(...option);
  assert.equal(first.code, 0, first.output);
  assert.match(
    first.output,
    /openapi\.json: read, response: a custom check is not described/,
  );
  const content = readFileSync(file, 'utf8');
  await assertValid(JSON.parse(content));
  assert.ok(!content.includes(root) && !content.includes('read.contract'));
  assert.match((await run(...option, '--check')).output, /up to date/);
  assert.equal(readFileSync(file, 'utf8'), content);

  // A change of the contract makes the file old, and --check does not write.
  write('src/read.contract.ts', contract('/items/:key'));
  const stale = await run(...option, '--check');
  assert.equal(stale.code, 1);
  assert.match(stale.output, /Out of date: .*openapi\.json/);
  assert.equal(readFileSync(file, 'utf8'), content);

  for (const [list, expected] of [
    ['', /read \(GET \/items\/\{\}\) has a route, but/],
    ['read, extra', /extra \(GET \/extra\) is in createOpenApi, but no route/],
  ]) {
    write('src/openapi.ts', document(list));
    const result = await run(...option);
    assert.equal(result.code, 1);
    assert.match(result.output, expected);
    assert.equal(readFileSync(file, 'utf8'), content);
  }

  write('src/openapi.ts', 'export default {};');
  assert.match((await run(...option)).output, /must export the result of/);
  assert.match(
    (await run('--openapi', 'src/none.ts')).output,
    /Could not import .*none\.ts/,
  );
  assert.match(
    (await run(...option, '--watch')).output,
    /Use --openapi without --watch/,
  );

  // Without the option nothing changes for it.
  rmSync(file);
  assert.equal((await run()).code, 0);
  assert.equal(existsSync(file), false);
});
