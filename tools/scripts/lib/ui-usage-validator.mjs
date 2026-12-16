import { parseTemplate } from '@angular/compiler';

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
  ('click dblclick mousedown mouseup mouseenter mouseleave mousemove mouseover ' +
    'mouseout contextmenu pointerdown pointerup pointermove pointerenter ' +
    'pointerleave keydown keyup focus blur focusin focusout input change submit ' +
    'scroll wheel drop dragover dragstart dragend touchstart touchend ngSubmit ' +
    'ngModelChange').split(' '),
);

/**
 * Checks an Angular template against the UI manifest: unknown components,
 * inputs and outputs, values outside a union, and missing required inputs.
 * Returns a list of messages, empty when the template is valid.
 */
export function validateTemplate(template, manifest) {
  const index = indexManifest(manifest);
  const problems = [];
  const parsed = parseTemplate(template, 'snippet.html', {
    preserveWhitespaces: false,
  });
  for (const error of parsed.errors ?? []) {
    problems.push(`The template does not parse: ${error.msg}`);
  }
  for (const element of elementsOf(parsed.nodes)) {
    problems.push(...validateElement(element, index));
  }
  return [...new Set(problems)];
}

/** Names the manifest declarations that a template uses. */
export function declarationsUsedBy(template, manifest) {
  const index = indexManifest(manifest);
  const used = new Set();
  const { nodes } = parseTemplate(template, 'snippet.html');
  for (const element of elementsOf(nodes)) {
    for (const match of matching(element, index)) used.add(match.name);
  }
  return [...used];
}

function indexManifest(manifest) {
  const alternatives = manifest.declarations.flatMap((declaration) =>
    declaration.selector.split(',').map((part) => ({
      declaration,
      ...parseSelector(part.trim()),
    })),
  );
  const slots = new Set(
    manifest.declarations
      .flatMap((declaration) => declaration.slots ?? [])
      .flatMap((slot) => [...slot.matchAll(/\[([\w-]+)/g)].map((match) => match[1])),
  );
  const tags = new Set(
    manifest.declarations
      .flatMap((declaration) => declaration.slots ?? [])
      .filter((slot) => /^[\w-]+$/.test(slot)),
  );
  return { alternatives, slots, tags };
}

function parseSelector(selector) {
  return {
    tag: /^[a-z][\w-]*/i.exec(selector)?.[0],
    attributes: [...selector.matchAll(/\[([\w-]+)\]/g)].map((match) => match[1]),
  };
}

function elementsOf(nodes) {
  const found = [];
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (Array.isArray(node.attributes) && Array.isArray(node.inputs)) {
      found.push(node);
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

function matching(element, { alternatives }) {
  const present = new Set([
    ...element.attributes.map((attribute) => attribute.name),
    ...element.inputs.map((input) => input.name),
    ...(element.templateAttrs ?? []).map((attribute) => attribute.name),
  ]);
  return alternatives
    .filter(
      ({ tag, attributes }) =>
        (tag || attributes.length > 0) &&
        (!tag || tag === element.name) &&
        attributes.every((attribute) => present.has(attribute)),
    )
    .map(({ declaration }) => declaration);
}

function validateElement(element, index) {
  const tag = element.name ?? 'ng-template';
  const matches = matching(element, index);
  const isNeural = tag.startsWith('n-');
  const where = `<${tag}>`;
  if (isNeural && !matches.some(({ selector }) => selector.includes(tag))) {
    return index.tags.has(tag) ? [] : [`${where} does not exist.`];
  }

  const problems = [];
  const inputs = new Map(
    matches.flatMap((match) => match.inputs.map((input) => [input.name, input])),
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
  const given = new Set();
  const known = (name) =>
    inputs.has(name) ||
    index.slots.has(name) ||
    GLOBAL_ATTRIBUTES.test(name) ||
    (hasForms && FORMS_ATTRIBUTES.has(name)) ||
    matches.some(({ selector }) => selector.includes(`[${name}]`));
  // On a native element only n-prefixed names can be checked.
  const checked = (name) => isNeural || /^n[A-Z]/.test(name);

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
    if (input.values && typeof literal === 'string' && !input.values.includes(literal)) {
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

function invalidValue(where, input, value) {
  return `${where} does not accept ${input.name}="${value}". Use one of: ${input.values.join(', ')}.`;
}
