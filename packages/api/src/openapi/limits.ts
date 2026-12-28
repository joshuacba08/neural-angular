/** The part of a Zod 4 schema or check that this reads. */
interface ZodNode {
  readonly _zod: { readonly def: Readonly<Record<string, unknown>> };
}

export interface ValidatorLimit {
  /** Such as `.items[].name`. */
  readonly at: string;
  readonly reason: string;
}

const CHECKS: Readonly<Record<string, string>> = {
  custom: 'a custom check is not described',
  property: 'a check of a property is not described',
  overwrite: 'a change before the checks, such as a trim, is not described',
};
const TYPES: Readonly<Record<string, string>> = {
  pipe: 'only one side of a transform is described',
  catch: 'invalid values are accepted and replaced, which is not described',
};

/**
 * What the JSON Schema of a Zod schema leaves out without an error. Zod
 * documents `_zod.def` for libraries. Other validators return nothing here.
 */
export function validatorLimits(schema: unknown): ValidatorLimit[] {
  const limits = new Map<string, ValidatorLimit>();
  const seen = new Set<unknown>();
  const visit = (value: unknown, at: string): void => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item, at);
      return;
    }
    if (!isNode(value) || seen.has(value)) return;
    seen.add(value);
    const { def } = value._zod;
    const found =
      CHECKS[String(def['check'])] ??
      // A custom schema has no conversion, so it was already reported.
      TYPES[String(def['type'])];
    if (found) limits.set(`${at} ${found}`, { at, reason: found });
    for (const [key, item] of Object.entries(def)) {
      if (key === 'shape' && typeof item === 'object' && item !== null) {
        for (const [name, field] of Object.entries(item)) {
          visit(field, `${at}.${name}`);
        }
      } else if (key === 'getter' && typeof item === 'function') {
        visit(item(), at);
      } else if (key === 'element' || key === 'items' || key === 'rest') {
        visit(item, `${at}[]`);
      } else visit(item, at);
    }
  };
  visit(schema, '');
  return [...limits.values()];
}

function isNode(value: unknown): value is ZodNode {
  return (
    typeof value === 'object' &&
    value !== null &&
    '_zod' in value &&
    typeof (value as Partial<ZodNode>)._zod?.def === 'object'
  );
}
