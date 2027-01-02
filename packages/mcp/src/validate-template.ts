import { parseTemplate } from '@angular/compiler';
import type { ApiDeclaration, ApiInput, ApiManifest } from './manifest.ts';

/** The parts that this file reads of an element or template in the AST. */
interface TemplateElement {
  name?: string;
  attributes: { name: string; value: string }[];
  inputs: {
    name: string;
    type: number;
    value?: { ast?: { value?: unknown } };
  }[];
  outputs: { name: string; type: number }[];
  templateAttrs?: { name: string }[];
}

interface Alternative {
  declaration: ApiDeclaration;
  package: string;
  tag?: string;
  attributes: string[];
}

interface ManifestIndex {
  alternatives: Alternative[];
  slots: Set<string>;
  tags: Set<string>;
}

const FORMS_ATTRIBUTES = new Set([
  'formControl',
  'formControlName',
  'formGroup',
  'formGroupName',
  'formArrayName',
  'ngModel',
  'ngModelOptions',
  'name',
]);
const GLOBAL_ATTRIBUTES =
  /^(class|style|id|role|tabindex|title|hidden|lang|dir|slot|ngClass|ngStyle|aria-.+|data-.+|i18n.*)$/;
const DOM_EVENTS = new Set(
  (
    'click dblclick mousedown mouseup mouseenter mouseleave mousemove mouseover ' +
    'mouseout contextmenu pointerdown pointerup pointermove pointerenter ' +
    'pointerleave keydown keyup focus blur focusin focusout input change submit ' +
    'scroll wheel drop dragover dragstart dragend touchstart touchend ngSubmit ' +
    'ngModelChange'
  ).split(' '),
);

/**
 * Checks an Angular template against the manifests: unknown components,
 * inputs and outputs, values outside a union, and missing required inputs.
 * `ownTags` are components of the project that also start with `n-`.
 * Returns a list of messages, empty when the template is valid.
 */
export function validateTemplate(
  template: string,
  manifests: readonly ApiManifest[],
  ownTags: ReadonlySet<string> = new Set(),
): string[] {
  const index = indexManifests(manifests);
  const problems: string[] = [];
  const parsed = parseTemplate(template, 'snippet.html', {
    preserveWhitespaces: false,
  });
  for (const error of parsed.errors ?? []) {
    problems.push(`The template does not parse: ${error.msg}`);
  }
  for (const element of elementsOf(parsed.nodes)) {
    problems.push(...validateElement(element, index, ownTags));
  }
  return [...new Set(problems)];
}

/** The components and directives that a template uses. */
export function declarationsUsedBy(
  template: string,
  manifests: readonly ApiManifest[],
): { name: string; package: string }[] {
  const index = indexManifests(manifests);
  const used = new Map<string, string>();
  const { nodes } = parseTemplate(template, 'snippet.html');
  for (const element of elementsOf(nodes)) {
    for (const match of matching(element, index)) {
      used.set(match.declaration.name, match.declaration.from ?? match.package);
    }
  }
  return [...used].map(([name, owner]) => ({ name, package: owner }));
}

function indexManifests(manifests: readonly ApiManifest[]): ManifestIndex {
  const declarations = manifests.flatMap((manifest) => manifest.declarations);
  const alternatives = manifests.flatMap((manifest) =>
    manifest.declarations.flatMap((declaration) =>
      declaration.selector.split(',').map((part) => ({
        declaration,
        package: manifest.package,
        ...parseSelector(part.trim()),
      })),
    ),
  );
  const slots = new Set(
    declarations
      .flatMap((declaration) => declaration.slots ?? [])
      .flatMap((slot) =>
        [...slot.matchAll(/\[([\w-]+)/g)].map((match) => match[1]),
      ),
  );
  const tags = new Set(
    declarations
      .flatMap((declaration) => declaration.slots ?? [])
      .filter((slot) => /^[\w-]+$/.test(slot)),
  );
  return { alternatives, slots, tags };
}

function parseSelector(selector: string) {
  return {
    tag: /^[a-z][\w-]*/i.exec(selector)?.[0],
    attributes: [...selector.matchAll(/\[([\w-]+)\]/g)].map(
      (match) => match[1],
    ),
  };
}

function elementsOf(nodes: unknown): TemplateElement[] {
  const found: TemplateElement[] = [];
  // The node classes differ, but all of them keep children in these fields.
  const visit = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    const node = value as Record<string, unknown>;
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (Array.isArray(node.attributes) && Array.isArray(node.inputs)) {
      found.push(node as unknown as TemplateElement);
    }
    visit(node.children);
    visit(node.branches);
    visit(node.cases);
    visit(node.groups);
    visit(node.empty);
    visit(node.placeholder);
    visit(node.loading);
    visit(node.error);
  };
  visit(nodes);
  return found;
}

function matching(
  element: TemplateElement,
  { alternatives }: ManifestIndex,
): Alternative[] {
  const present = new Set([
    ...element.attributes.map((attribute) => attribute.name),
    ...element.inputs.map((input) => input.name),
    ...(element.templateAttrs ?? []).map((attribute) => attribute.name),
  ]);
  const name = element.name ?? 'ng-template';
  return alternatives.filter(
    ({ tag, attributes }) =>
      (tag || attributes.length > 0) &&
      (!tag || tag === name) &&
      attributes.every((attribute) => present.has(attribute)),
  );
}

function validateElement(
  element: TemplateElement,
  index: ManifestIndex,
  ownTags: ReadonlySet<string>,
): string[] {
  const tag = element.name ?? 'ng-template';
  const matches = matching(element, index).map(
    ({ declaration }) => declaration,
  );
  const isNeural = tag.startsWith('n-');
  const where = `<${tag}>`;
  if (isNeural && !matches.some(({ selector }) => selector.includes(tag))) {
    return index.tags.has(tag) || ownTags.has(tag)
      ? []
      : [`${where} does not exist.`];
  }

  const problems: string[] = [];
  const inputs = new Map(
    matches.flatMap((match) =>
      match.inputs.map((input) => [input.name, input] as const),
    ),
  );
  const outputs = new Set(
    matches.flatMap((match) => [
      ...match.outputs.map((output) => output.name),
      ...match.inputs
        .filter((input) => input.twoWay)
        .map((input) => `${input.name}Change`),
    ]),
  );
  const hasForms = matches.some((match) => match.forms);
  const given = new Set<string>();
  const known = (name: string) =>
    inputs.has(name) ||
    index.slots.has(name) ||
    GLOBAL_ATTRIBUTES.test(name) ||
    (hasForms && FORMS_ATTRIBUTES.has(name)) ||
    matches.some(({ selector }) => selector.includes(`[${name}]`));
  // On a native element only n-prefixed names can be checked.
  const checked = (name: string) => isNeural || /^n[A-Z]/.test(name);

  for (const attribute of element.attributes) {
    const { name, value } = attribute;
    given.add(name);
    const input = inputs.get(name);
    if (!input) {
      if (checked(name) && !known(name)) {
        problems.push(`${where} has no input "${name}".`);
      }
      continue;
    }
    if (input.values && value !== '' && !input.values.includes(value)) {
      problems.push(invalidValue(where, input, value));
    } else if (/^(boolean|number)\b/.test(input.type) && !input.transform) {
      problems.push(
        `${where} needs [${name}]="${value || 'true'}": "${name}" is a ${input.type}, not text.`,
      );
    }
  }

  for (const bound of element.inputs) {
    const { name } = bound;
    given.add(name);
    // 0 is a property, 5 a two-way binding; the rest are attr., class., style.
    if (bound.type !== 0 && bound.type !== 5) continue;
    const input = inputs.get(name);
    if (!input) {
      if (checked(name) && !known(name)) {
        problems.push(`${where} has no input "${name}".`);
      }
      continue;
    }
    if (bound.type === 5 && !outputs.has(`${name}Change`)) {
      problems.push(`${where} does not support [(${name})].`);
    }
    const literal = bound.value?.ast?.value;
    if (
      input.values &&
      typeof literal === 'string' &&
      !input.values.includes(literal)
    ) {
      problems.push(invalidValue(where, input, literal));
    }
  }

  for (const { name, type } of element.outputs) {
    if (type === 2) continue; // Two-way bindings are checked as inputs.
    const event = name.split('.')[0];
    if (isNeural && !outputs.has(name) && !DOM_EVENTS.has(event)) {
      problems.push(`${where} has no output "${name}".`);
    }
  }

  for (const input of inputs.values()) {
    if (input.required && !given.has(input.name)) {
      problems.push(`${where} needs the required input "${input.name}".`);
    }
  }
  return problems;
}

function invalidValue(where: string, input: ApiInput, value: string): string {
  return `${where} does not accept ${input.name}="${value}". Use one of: ${input.values?.join(', ')}.`;
}
