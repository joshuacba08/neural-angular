import { exportedNames, type ApiManifest } from './manifest.ts';
import { declarationsUsedBy, validateTemplate } from './validate-template.ts';

export interface UsageReport {
  problems: string[];
  /** Templates found in the code. Zero means that no template was checked. */
  templates: number;
}

/**
 * Checks Angular code against the manifests. The code can be a component
 * class, a template, or a template with its import statements above it.
 */
export function validateUsage(
  code: string,
  manifests: readonly ApiManifest[],
): UsageReport {
  const problems: string[] = [];
  const exportsOf = new Map(
    manifests.map((manifest) => [manifest.package, exportedNames(manifest)]),
  );
  const entryOf = new Map(
    manifests.flatMap(({ declarations, services, types, symbols }) =>
      [...declarations, ...services, ...types, ...symbols].flatMap(
        ({ name, from }) => (from ? [[name, from] as const] : []),
      ),
    ),
  );
  // Names can also come from a path alias or a file that re-exports them.
  const imported = new Set<string>();
  const ownTags = new Set(
    [...code.matchAll(/\bselector:\s*['"`]([a-z][\w-]*)['"`]/g)].map(
      ([, selector]) => selector,
    ),
  );

  for (const { names, from } of namedImports(code)) {
    for (const name of names) imported.add(name);
    const entry = entryPoint(from, manifests);
    if (!entry) {
      for (const name of names) ownTags.add(tagOf(name));
      continue;
    }
    if (!entry.exists) {
      problems.push(
        `"${from}" is not an entry point. Import from "${entry.package}".`,
      );
    }
    for (const name of names) {
      const home = entryOf.get(name);
      if (home && home !== from) {
        problems.push(`${name} is exported by "${home}", not by "${from}".`);
        continue;
      }
      if (exportsOf.get(entry.package)?.has(name)) continue;
      const owner = [...exportsOf].find(([, exported]) => exported.has(name));
      problems.push(
        owner
          ? `${name} is exported by "${owner[0]}", not by "${entry.package}".`
          : `"${entry.package}" does not export ${name}.`,
      );
    }
  }

  let checked = 0;
  for (const part of componentsOf(code)) {
    const templates = templatesOf(part);
    const isComponent = part.startsWith('@Component');
    const metadataImports = componentImports(part);
    checked += templates.length;
    for (const template of templates) {
      problems.push(...validateTemplate(template, manifests, ownTags));
      if (!isComponent && imported.size === 0) continue;
      for (const { name, package: owner } of declarationsUsedBy(
        template,
        manifests,
      )) {
        if (!imported.has(name)) {
          problems.push(
            `${name} is used but not imported. Add it to the import from "${owner}".`,
          );
        } else if (metadataImports && !metadataImports.has(name)) {
          problems.push(
            `${name} is used but is not in the "imports" of the component.`,
          );
        }
      }
    }
  }
  return { problems: [...new Set(problems)], templates: checked };
}

/** The usual tag of a component of the project: `SignIn` gives `n-sign-in`. */
function tagOf(className: string): string {
  const words = className
    .replace(/Component$/, '')
    .replace(/^N(?=[A-Z])/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2');
  return `n-${words.toLowerCase()}`;
}

/** The code of each component, or all of it when there is none. */
function componentsOf(code: string): string[] {
  const parts = code
    .split(/(?=@Component\s*\()/)
    .filter((part) => part.startsWith('@Component'));
  return parts.length > 0 ? parts : [code];
}

function namedImports(code: string): { names: string[]; from: string }[] {
  const pattern =
    /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+['"]([^'"]+)['"]/g;
  return [...code.matchAll(pattern)].map(([, names, from]) => ({
    from,
    names: names
      .split(',')
      .map((part) => part.trim().replace(/^type\s+/, ''))
      .map((part) => part.split(/\s+as\s+/)[0])
      .filter(Boolean),
  }));
}

/** The package that an import path belongs to, if it has a manifest. */
function entryPoint(from: string, manifests: readonly ApiManifest[]) {
  const owner = manifests.find(
    (manifest) =>
      from === manifest.package || from.startsWith(`${manifest.package}/`),
  );
  if (!owner) return undefined;
  return {
    package: owner.package,
    exists:
      from === owner.package ||
      from === '@neuralangular/angular-flow/core' ||
      from === '@neuralangular/angular-flow/layouts' ||
      from === '@neuralangular/angular-flow/export' ||
      from === '@neuralangular/angular-flow/notations',
  };
}

/**
 * The names in the `imports` array of a component, or undefined when the array
 * is missing or uses expressions that cannot be read without running the code.
 */
function componentImports(code: string): Set<string> | undefined {
  const list = /@Component\s*\([\s\S]*?\bimports:\s*\[([^\]]*)\]/.exec(
    code,
  )?.[1];
  if (list === undefined) return undefined;
  const names = list
    .replace(/\/\/.*$/gm, '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  // A constant may hold several components, such as `imports: [SHARED]`.
  return names.every((name) =>
    /^[A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*$/.test(name),
  )
    ? new Set(names)
    : undefined;
}

/** The inline templates of a component, or the markup after the imports. */
function templatesOf(code: string): string[] {
  const inline = [
    ...code.matchAll(
      /\btemplate:\s*(?:`((?:\\[\s\S]|[^`\\])*)`|'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")/g,
    ),
  ];
  if (inline.length > 0) {
    return inline.map((match) => match[1] ?? match[2] ?? match[3] ?? '');
  }
  const lines = code.split(/\r?\n/);
  const start = lines.findIndex((line) =>
    /^\s*(<|@(if|for|switch|defer|let)\b)/.test(line),
  );
  if (start === -1) return [];
  // Markup inside a string of another kind of file is not a template.
  const before = lines.slice(0, start).join('\n');
  if ((before.match(/`/g)?.length ?? 0) % 2 === 1) return [];
  const length = lines
    .slice(start)
    .findIndex((line) =>
      /^(\/\/|this\.|const |let |export |class |@Component)/.test(line),
    );
  return [
    lines.slice(start, length === -1 ? undefined : start + length).join('\n'),
  ];
}
