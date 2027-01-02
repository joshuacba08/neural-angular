import {
  describeOrigin,
  PACKAGE_OF,
  type DomainKnowledge,
} from './knowledge.ts';
import type {
  ApiDeclaration,
  ApiMethod,
  ApiProperty,
  ApiType,
} from './manifest.ts';

const MAX_RELATED_TYPES = 8;

/** Describes one exported name, or returns undefined if it does not exist. */
export function describeApi(
  name: string,
  knowledge: readonly DomainKnowledge[],
): string | undefined {
  for (const entry of knowledge) {
    const text = describeIn(name, entry);
    if (text) return text;
  }
  return undefined;
}

function describeIn(
  name: string,
  knowledge: DomainKnowledge,
): string | undefined {
  const { manifest, domain } = knowledge;
  const wanted = name.trim().replace(/^<|\/?>$/g, '');
  const origin = `Source: ${describeOrigin(knowledge)}`;
  const importLine = (symbol: string, type = false, from = PACKAGE_OF[domain]) =>
    `import { ${type ? 'type ' : ''}${symbol} } from '${from}';`;

  const declaration =
    manifest.declarations.find((candidate) => candidate.name === wanted) ??
    manifest.declarations.find(({ selector }) =>
      selector
        .split(',')
        .map((part) => part.trim())
        .some((part) => part === wanted || part === `[${wanted}]`),
    );
  if (declaration) {
    const members = [...declaration.inputs, ...declaration.outputs];
    return [
      `# ${declaration.name} (${declaration.kind})`,
      importLine(declaration.name, false, declaration.from),
      ...declarationLines(declaration),
      ...relatedTypes(
        members.map(({ type }) => type),
        manifest.types,
      ),
      origin,
    ].join('\n');
  }

  const service = manifest.services.find(
    (candidate) => candidate.name === wanted,
  );
  if (service) {
    const { methods = [], properties = [] } = service;
    return [
      `# ${service.name} (service)`,
      importLine(service.name, false, service.from),
      ...notes(service),
      ...propertyLines(properties),
      ...methodLines(methods),
      ...relatedTypes(
        [
          ...properties.map(({ type }) => type),
          ...methods.map(({ signature }) => signature),
        ],
        manifest.types,
      ),
      origin,
    ].join('\n');
  }

  const type = manifest.types.find((candidate) => candidate.name === wanted);
  if (type) {
    return [
      `# ${type.name} (type)`,
      importLine(type.name, true, type.from),
      ...notes(type),
      type.definition,
      ...relatedTypes([type.definition], manifest.types, type.name),
      origin,
    ].join('\n');
  }

  const symbol = manifest.symbols.find(
    (candidate) => candidate.name === wanted,
  );
  if (symbol) {
    return [
      `# ${symbol.name} (${symbol.kind})`,
      importLine(symbol.name, false, symbol.from),
      ...notes(symbol),
      ...(symbol.type ? [`${symbol.name}${symbol.type}`] : []),
      ...relatedTypes([symbol.type ?? ''], manifest.types),
      origin,
    ].join('\n');
  }
  return undefined;
}

function declarationLines(declaration: ApiDeclaration): string[] {
  const { inputs, outputs, methods = [], slots = [], tokens } = declaration;
  return [
    `Selector: ${declaration.selector}`,
    ...notes(declaration),
    ...(inputs.length > 0 ? ['', '## Inputs'] : []),
    ...inputs.map((input) => {
      const binding = input.twoWay ? `[(${input.name})]` : input.name;
      const type = input.values
        ? input.values.map((value) => `'${value}'`).join(' | ')
        : input.type;
      const initial = input.required ? 'required' : `default ${input.default}`;
      return `- ${binding}: ${type} (${initial}). ${input.description ?? ''}`;
    }),
    ...(outputs.length > 0 ? ['', '## Outputs'] : []),
    ...outputs.map(
      ({ name, type, description }) =>
        `- (${name}): ${type}. ${description ?? ''}`,
    ),
    ...methodLines(methods),
    ...(slots.length > 0 ? ['', '## Content'] : []),
    ...slots.map((slot) =>
      slot === '*' ? '- Any content.' : `- Content that matches ${slot}.`,
    ),
    ...(tokens ? ['', `CSS tokens: ${tokens.join(', ')}`] : []),
  ];
}

function propertyLines(properties: readonly ApiProperty[]): string[] {
  if (properties.length === 0) return [];
  return [
    '',
    '## Properties',
    ...properties.map(
      ({ name, type, description }) => `- ${name}: ${type}. ${description}`,
    ),
  ];
}

function methodLines(methods: readonly ApiMethod[]): string[] {
  if (methods.length === 0) return [];
  return [
    '',
    '## Methods',
    ...methods.map(({ name, signature, description }) =>
      `- ${name}${signature}. ${description ?? ''}`.trimEnd(),
    ),
  ];
}

function notes(entry: {
  description?: string;
  experimental?: boolean;
  internal?: boolean;
  deprecated?: string | boolean;
}): string[] {
  const lines: string[] = [];
  if (entry.description) lines.push(entry.description);
  if (entry.experimental) {
    lines.push('Experimental: its API can change in a minor release.');
  }
  if (entry.deprecated) {
    const reason = entry.deprecated === true ? '' : ` ${entry.deprecated}`;
    lines.push(`Deprecated.${reason}`);
  }
  if (entry.internal) {
    lines.push('Internal: apps should not use it directly.');
  }
  return lines;
}

/** The definitions of the package's own types that the given texts mention. */
function relatedTypes(
  texts: readonly string[],
  types: readonly ApiType[],
  except?: string,
): string[] {
  const mentioned = new Set(
    texts.flatMap((text) => text.match(/\bN[A-Z]\w*/g) ?? []),
  );
  const related = types.filter(
    ({ name }) => name !== except && mentioned.has(name),
  );
  if (related.length === 0) return [''];
  const rest = related.slice(MAX_RELATED_TYPES).map(({ name }) => name);
  return [
    '',
    '## Types',
    ...related.slice(0, MAX_RELATED_TYPES).map(({ definition }) => definition),
    ...(rest.length > 0
      ? [`More types, with get_api: ${rest.join(', ')}`]
      : []),
    '',
  ];
}
