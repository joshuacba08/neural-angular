import type {
  StandardJSONSchemaV1,
  StandardSchemaV1 as Schema,
} from '@standard-schema/spec';
import { findConflicts } from '../lib/conflict.js';
import type { EndpointDefinition } from '../lib/endpoint.js';
import { validatorLimits } from './limits.js';

export type JsonSchema = Record<string, unknown>;

export interface OpenApiOptions {
  info: { title: string; version: string; description?: string };
  servers?: readonly { url: string; description?: string }[];
  /**
   * How a caller identifies itself in protected operations, by name. Any one
   * of them is enough. The contracts do not know it.
   */
  securitySchemes?: Readonly<Record<string, Record<string, unknown>>>;
  /**
   * Converts a schema to JSON Schema 2020-12, for validators without
   * `~standard.jsonSchema`. `io` tells which side travels: `input` in
   * requests, `output` in responses. It must throw for what it cannot convert.
   */
  // The application knows its validator, and this package does not.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  toJsonSchema?: (schema: any, io: 'input' | 'output') => object;
}

/** A part of an operation that the document leaves out. */
export interface OpenApiProblem {
  readonly id: string;
  /** Such as `body.name`. */
  readonly at: string;
  readonly reason: string;
}

export interface OpenApiDocument {
  readonly openapi: '3.1.0';
  readonly info: OpenApiOptions['info'];
  readonly servers?: OpenApiOptions['servers'];
  readonly paths: Record<string, Record<string, Record<string, unknown>>>;
  readonly components: Record<string, Record<string, unknown>>;
}

export interface OpenApiResult {
  readonly document: OpenApiDocument;
  readonly problems: readonly OpenApiProblem[];
}

/** Statuses that the server also uses for codes outside the contract. */
const SHARED_STATUSES = new Set([400, 401, 403, 404, 405, 413, 415, 429]);
const ERROR = { $ref: '#/components/schemas/Error' };

/**
 * Describe the contracts as OpenAPI 3.1. What a schema cannot express is left
 * out of the document and returned in `problems`, never guessed.
 */
export function createOpenApi(
  endpoints: readonly EndpointDefinition[],
  options: OpenApiOptions,
): OpenApiResult {
  const conflicts = findConflicts(endpoints, ({ id }) => id);
  if (conflicts.length) throw new Error(conflicts.join('\n'));

  const problems: OpenApiProblem[] = [];
  const schemas: Record<string, unknown> = {
    Error: {
      type: 'object',
      properties: {
        error: {
          type: 'object',
          properties: {
            code: { type: 'string' },
            message: { type: 'string' },
          },
          required: ['code', 'message'],
        },
        requestId: { type: 'string' },
      },
      required: ['error', 'requestId'],
    },
  };
  const paths: OpenApiDocument['paths'] = {};
  const templates = new Map<string, string>();

  for (const endpoint of [...endpoints].sort((a, b) =>
    a.id < b.id ? -1 : 1,
  )) {
    const { id } = endpoint;
    const report = (at: string, reason: string) =>
      problems.push({ id, at, reason });

    /** The schema of one part, or undefined after reporting why not. */
    const convert = (at: string, schema: Schema, io: 'input' | 'output') => {
      let converted: JsonSchema;
      try {
        converted = toJson(schema, io, options);
      } catch (error) {
        if (error instanceof MissingConverter) {
          throw new Error(
            `${id}: its validator does not convert to JSON Schema by itself. ` +
              'Pass toJsonSchema to createOpenApi.',
          );
        }
        report(at, message(error));
        return undefined;
      }
      for (const limit of validatorLimits(schema)) {
        report(at + limit.at, limit.reason);
      }
      return converted;
    };
    /** Moves a schema with references to the components, where they work. */
    const place = (at: string, schema: JsonSchema) => {
      try {
        return hoist(schema, `${id}.${at}`, schemas);
      } catch (error) {
        report(at, message(error));
        return undefined;
      }
    };

    // OpenAPI has one name per position. The names never travel.
    const shape = endpoint.path.replace(/:[^/]+/g, '{}');
    const template =
      templates.get(shape) ?? endpoint.path.replace(/:([^/]+)/g, '{$1}');
    templates.set(shape, template);
    const names = [...template.matchAll(/\{(.+?)\}/g)].map(([, name]) => name);
    const keys = [...endpoint.path.matchAll(/:([^/]+)/g)].map(([, key]) => key);

    const parameters: JsonSchema[] = [];
    const fieldsOf = (at: string, schema: Schema) => {
      const converted = convert(at, schema, 'input');
      const placed = converted && place(at, converted);
      if (!placed) return undefined;
      const fields = resolve(placed, schemas);
      if (!isRecord(fields['properties'])) {
        report(at, 'it is not one object with named fields');
        return undefined;
      }
      const rules = Object.keys(fields).filter((key) => !PLAIN.has(key));
      if (rules.length) {
        report(
          at,
          `rules between fields are not described: ${rules.join(', ')}`,
        );
      }
      return {
        properties: fields['properties'],
        required: Array.isArray(fields['required']) ? fields['required'] : [],
      };
    };
    if (endpoint.params) {
      const fields = fieldsOf('params', endpoint.params);
      keys.forEach((key, i) =>
        parameters.push({
          name: names[i],
          in: 'path',
          required: true,
          schema: own(fields?.properties, key) ?? { type: 'string' },
        }),
      );
    }
    if (endpoint.query) {
      const fields = fieldsOf('query', endpoint.query.schema);
      for (const [name, kind] of Object.entries(endpoint.query.fields)) {
        parameters.push({
          name,
          in: 'query',
          ...(fields?.required.includes(name) && { required: true }),
          // The contract itself says this much.
          schema:
            own(fields?.properties, name) ??
            (kind === 'many'
              ? { type: 'array', items: { type: 'string' } }
              : { type: 'string' }),
        });
      }
    }

    const content = (at: string, schema: Schema, io: 'input' | 'output') => {
      const converted = convert(at, schema, io);
      const placed = converted && place(at, converted);
      return {
        described: placed !== undefined,
        content: { 'application/json': placed ? { schema: placed } : {} },
      };
    };
    let requestBody: JsonSchema | undefined;
    if (endpoint.body) {
      const { described, content: body } = content(
        'body',
        endpoint.body,
        'input',
      );
      requestBody = {
        ...(!described && { description: NOT_DESCRIBED }),
        required: !accepts(endpoint.body, undefined),
        content: body,
      };
    }

    const responses: Record<string, unknown> = {};
    const success = endpoint.status ?? 200;
    if (endpoint.response) {
      const { described, content: body } = content(
        'response',
        endpoint.response,
        'output',
      );
      responses[success] = {
        description: described ? 'Success' : `Success. ${NOT_DESCRIBED}`,
        // HTTP gives a HEAD no body.
        ...(endpoint.method !== 'HEAD' && { content: body }),
      };
    } else responses[success] = { description: 'Success, without a body' };

    const failure = (description: string, schema: object = ERROR) => ({
      description,
      content: { 'application/json': { schema } },
    });
    if (parameters.length || endpoint.body) {
      responses[400] = failure('Invalid request');
    }
    if (endpoint.protected) {
      responses[401] = failure('The caller is not identified');
      responses[403] = failure('The caller has no access');
      if (!options.securitySchemes) {
        report('security', 'how to identify the caller needs securitySchemes');
      }
    }
    const codes = new Map<number, string[]>();
    for (const [code, status] of Object.entries(endpoint.errors ?? {})) {
      codes.set(status, [...(codes.get(status) ?? []), code].sort());
    }
    for (const [status, list] of codes) {
      const known = responses[status] as { description: string } | undefined;
      const description = `${known ? `${known.description}, or ` : ''}${list.join(', ')}`;
      responses[status] = failure(
        description,
        SHARED_STATUSES.has(status) || known
          ? ERROR
          : {
              allOf: [
                ERROR,
                {
                  properties: {
                    error: { properties: { code: { enum: list } } },
                  },
                },
              ],
            },
      );
    }
    responses['default'] = failure('Any other error');

    (paths[template] ??= {})[endpoint.method.toLowerCase()] = {
      operationId: id,
      ...(parameters.length && { parameters }),
      ...(requestBody && { requestBody }),
      responses,
      ...(endpoint.protected &&
        options.securitySchemes && {
          security: Object.keys(options.securitySchemes).map((name) => ({
            [name]: [],
          })),
        }),
    };
  }

  const { info, servers, securitySchemes } = options;
  return {
    document: {
      openapi: '3.1.0',
      info,
      ...(servers && { servers }),
      paths,
      components: { schemas, ...(securitySchemes && { securitySchemes }) },
    },
    problems,
  };
}

const NOT_DESCRIBED =
  'The contract checks this JSON, but its schema cannot be described here.';
const PLAIN = new Set([
  'type',
  'properties',
  'required',
  'additionalProperties',
  'title',
  'description',
  'id',
]);

class MissingConverter extends Error {}

const message = (error: unknown) =>
  error instanceof Error ? error.message : String(error);
const isRecord = (value: unknown): value is JsonSchema =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const own = (value: JsonSchema | undefined, key: string) =>
  value && Object.hasOwn(value, key) ? value[key] : undefined;

function toJson(
  schema: Schema,
  io: 'input' | 'output',
  { toJsonSchema }: OpenApiOptions,
): JsonSchema {
  const standard = schema['~standard'] as Schema.Props &
    Partial<StandardJSONSchemaV1.Props>;
  if (!toJsonSchema && !standard.jsonSchema) throw new MissingConverter();
  const converted = toJsonSchema
    ? toJsonSchema(schema, io)
    : standard.jsonSchema![io]({ target: 'draft-2020-12' });
  if (!isRecord(converted)) throw new Error('the converter returned no schema');
  // A copy: the converter may keep its object. It also drops hidden fields.
  const { $schema: _, ...rest } = JSON.parse(
    JSON.stringify(converted),
  ) as JsonSchema;
  return rest;
}

function accepts(schema: Schema, value: unknown): boolean {
  try {
    const result = schema['~standard'].validate(value);
    return 'value' in result && !result.issues;
  } catch {
    return false;
  }
}

/** Follows references between the components of the document. */
function resolve(
  schema: JsonSchema,
  schemas: Record<string, unknown>,
): JsonSchema {
  const seen = new Set<unknown>();
  let current = schema;
  while (typeof current['$ref'] === 'string' && !seen.has(current)) {
    seen.add(current);
    const next = schemas[current['$ref'].slice('#/components/schemas/'.length)];
    if (!isRecord(next)) break;
    current = next;
  }
  return current;
}

/** Keywords whose keys are names, not keywords. */
const NAMED = new Set([
  'properties',
  'patternProperties',
  'dependentSchemas',
  '$defs',
]);
/** Keywords that hold data, where `$ref` is an ordinary field. */
const DATA = new Set(['const', 'default', 'enum', 'example', 'examples']);

/**
 * References in a JSON Schema start at its own root. Inside the document that
 * root is another one, so the schema becomes a component.
 */
function hoist(
  schema: JsonSchema,
  name: string,
  schemas: Record<string, unknown>,
): JsonSchema {
  const { $defs, ...root } = schema;
  const defs = isRecord($defs) ? $defs : {};
  const base = componentName(name, schemas);
  const added: Record<string, unknown> = { [base]: undefined };
  const locals = new Map<string, string>();
  for (const key of Object.keys(defs)) {
    const local = componentName(`${base}.${key}`, { ...schemas, ...added });
    added[local] = undefined;
    locals.set(key, local);
  }

  let used = false;
  const pointer = (ref: string): string => {
    const [, head, key, rest] =
      /^#(?:\/(\$defs)\/([^/]+))?(.*)$/.exec(ref) ?? [];
    const target = head
      ? locals.get(
          decodeURIComponent(key).replaceAll('~1', '/').replaceAll('~0', '~'),
        )
      : base;
    if (rest === undefined || (rest && !rest.startsWith('/')) || !target) {
      throw new Error(`the reference ${ref} is outside its schema`);
    }
    used = true;
    return `#/components/schemas/${target}${rest}`;
  };
  const rewrite = (value: unknown, names = false): unknown => {
    if (Array.isArray(value)) return value.map((item) => rewrite(item));
    if (!isRecord(value)) return value;
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        names
          ? rewrite(item)
          : key === '$ref' && typeof item === 'string'
            ? pointer(item)
            : DATA.has(key)
              ? item
              : rewrite(item, NAMED.has(key)),
      ]),
    );
  };
  added[base] = rewrite(root);
  for (const [key, local] of locals) added[local] = rewrite(defs[key]);
  if (!used) return added[base] as JsonSchema;
  Object.assign(schemas, added);
  return { $ref: `#/components/schemas/${base}` };
}

function componentName(name: string, taken: object): string {
  const safe = name.replace(/[^a-zA-Z0-9._-]/g, '_');
  let result = safe;
  for (let n = 2; Object.hasOwn(taken, result); n += 1) result = `${safe}_${n}`;
  return result;
}
