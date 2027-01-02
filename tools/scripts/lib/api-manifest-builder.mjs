import { join, relative } from 'node:path';
import ts from 'typescript';

const LIFECYCLE_OR_FORMS = new Set([
  'constructor',
  'ngOnInit',
  'ngOnDestroy',
  'ngOnChanges',
  'ngDoCheck',
  'ngAfterContentInit',
  'ngAfterContentChecked',
  'ngAfterViewInit',
  'ngAfterViewChecked',
  'writeValue',
  'registerOnChange',
  'registerOnTouched',
  'setDisabledState',
  'validate',
  'registerOnValidatorChange',
]);

export const buildUiManifest = (root) =>
  buildManifest(root, 'packages/ui', '@neuralangular/angular-ui');

export const buildFlowManifest = (root) =>
  buildManifest(root, 'packages/flow', '@neuralangular/angular-flow', ['layouts', 'export', 'notations']);

export const buildChartsManifest = (root) =>
  buildManifest(root, 'packages/charts', '@neuralangular/angular-charts');

export const buildSchedulerManifest = (root) =>
  buildManifest(root, 'packages/scheduler', '@neuralangular/angular-scheduler');

export const buildMobileManifest = (root) =>
  buildManifest(root, 'packages/mobile', '@neuralangular/angular-mobile');

export const buildEditorManifest = (root) =>
  buildManifest(root, 'packages/editor', '@neuralangular/angular-editor');

/**
 * Reads the public API of a package from its TypeScript sources. What only
 * comes from one of its `otherEntries` says it in `from`.
 */
function buildManifest(root, folder, packageName, otherEntries = []) {
  const packageRoot = join(root, folder);
  const configPath = join(packageRoot, 'tsconfig.lib.json');
  const config = ts.parseJsonConfigFileContent(
    ts.readConfigFile(configPath, ts.sys.readFile).config,
    ts.sys,
    packageRoot,
  );
  const entries = [
    { path: join(packageRoot, 'src/index.ts') },
    ...otherEntries.map((name) => ({
      path: join(packageRoot, name, 'index.ts'),
      from: `${packageName}/${name}`,
    })),
  ];
  const program = ts.createProgram(
    entries.map(({ path }) => path),
    { ...config.options, noEmit: true },
  );
  const checker = program.getTypeChecker();
  const context = { checker, packageRoot, messages: englishMessages(program) };

  const declarations = [];
  const services = [];
  const types = [];
  const symbols = [];

  const found = new Map();
  for (const { path, from } of entries) {
    const module = checker.getSymbolAtLocation(program.getSourceFile(path));
    for (const exported of checker.getExportsOfModule(module)) {
      if (!found.has(exported.name)) found.set(exported.name, { exported, from });
    }
  }
  for (const { exported, from } of found.values()) {
    const symbol =
      exported.flags & ts.SymbolFlags.Alias
        ? checker.getAliasedSymbol(exported)
        : exported;
    const node = symbol.declarations?.[0];
    if (!node) continue;

    if (ts.isClassDeclaration(node)) {
      const decorator = angularDecorator(node);
      if (decorator?.name === 'Component' || decorator?.name === 'Directive') {
        declarations.push({
          ...describeDeclaration(exported.name, node, decorator, context),
          ...(from && { from }),
        });
      } else if (decorator?.name === 'Injectable') {
        services.push({
          name: exported.name,
          ...docsOf(node),
          source: sourceOf(node, context),
          ...prune({ properties: describeProperties(node, context) }),
          methods: describeMethods(node, context, { onlyDocumented: false }),
          ...(from && { from }),
        });
      } else {
        symbols.push({
          name: exported.name,
          kind: 'class',
          ...docsOf(node),
          source: sourceOf(node, context),
          ...(from && { from }),
        });
      }
    } else if (ts.isFunctionDeclaration(node) || ts.isVariableDeclaration(node)) {
      const isFunction = ts.isFunctionDeclaration(node);
      symbols.push({
        name: exported.name,
        kind: isFunction ? 'function' : 'constant',
        type: isFunction
          ? oneLine(
              checker.signatureToString(
                checker.getSignatureFromDeclaration(node),
                node,
                ts.TypeFormatFlags.NoTruncation,
              ),
            )
          : undefined,
        ...docsOf(isFunction ? node : node.parent.parent),
        source: sourceOf(node, context),
        ...(from && { from }),
      });
    } else if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) {
      types.push({
        name: exported.name,
        ...docsOf(node),
        source: sourceOf(node, context),
        definition: node
          .getText()
          .replaceAll('\r\n', '\n')
          .replace(/^export\s+(declare\s+)?/, ''),
        ...(from && { from }),
      });
    }
  }

  const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  return {
    schemaVersion: 1,
    package: packageName,
    declarations: declarations.sort(byName),
    services: services.sort(byName),
    types: types.sort(byName),
    symbols: symbols.sort(byName),
  };
}

/** Names every input, output and declaration that has no description. */
export function findUndocumented(manifest) {
  const missing = [];
  for (const declaration of manifest.declarations) {
    if (!declaration.description) missing.push(declaration.name);
    for (const member of [...declaration.inputs, ...declaration.outputs]) {
      if (!member.description) missing.push(`${declaration.name}.${member.name}`);
    }
  }
  for (const service of manifest.services) {
    if (!service.description) missing.push(service.name);
  }
  for (const symbol of manifest.symbols) {
    if (symbol.kind === 'function' && !symbol.description) {
      missing.push(symbol.name);
    }
  }
  return missing;
}

/** The members of a class, after the ones of the classes that it extends. */
function membersOf(node, { checker }) {
  const base = node.heritageClauses?.find(
    ({ token }) => token === ts.SyntaxKind.ExtendsKeyword,
  )?.types[0];
  const symbol = base && checker.getSymbolAtLocation(base.expression);
  const declaration = (
    symbol && symbol.flags & ts.SymbolFlags.Alias
      ? checker.getAliasedSymbol(symbol)
      : symbol
  )?.declarations?.find(ts.isClassDeclaration);
  return !declaration || declaration.getSourceFile().isDeclarationFile
    ? node.members
    : [...membersOf(declaration, { checker }), ...node.members];
}

function describeDeclaration(name, node, decorator, context) {
  const metadata = decorator.metadata;
  const source = node.getSourceFile();
  const template = stringProperty(metadata, 'template') ?? '';
  const inputs = [];
  const outputs = [];

  for (const member of membersOf(node, context)) {
    if (!ts.isPropertyDeclaration(member) && !ts.isSetAccessor(member)) continue;
    if (isHidden(member)) continue;
    const signal = describeSignalMember(member, context);
    const classic = signal ? undefined : describeDecoratorMember(member, context);
    const described = signal ?? classic;
    if (!described) continue;
    (described.kind === 'output' ? outputs : inputs).push(described.member);
  }

  return prune({
    name,
    kind: decorator.name === 'Component' ? 'component' : 'directive',
    selector: stringProperty(metadata, 'selector') ?? '',
    exportAs: stringProperty(metadata, 'exportAs'),
    ...docsOf(node),
    source: sourceOf(node, context),
    forms: /NG_VALUE_ACCESSOR/.test(metadata?.getText() ?? '') || undefined,
    inputs,
    outputs,
    methods: describeMethods(node, context, { onlyDocumented: true }),
    slots: contentSlots(template, metadata),
    tokens: [
      ...new Set(source.getText().match(/(?<=var\(\s*)--n-[a-z0-9-]+/g) ?? []),
    ].sort(),
  });
}

/** Members declared with input(), model() or output(). */
function describeSignalMember(member, context) {
  let call = member.initializer;
  if (!call || !ts.isCallExpression(call)) return undefined;
  const callee = call.expression.getText();
  const match = /^(input|model|output)(\.required)?$/.exec(callee);
  if (!match) return undefined;

  const [, kind, requiredSuffix] = match;
  const required = Boolean(requiredSuffix);
  const { checker } = context;
  const options = call.arguments[kind === 'output' || required ? 0 : 1];
  const alias = stringProperty(options, 'alias');
  const type = checker.getTypeAtLocation(member);
  const transform = /transform:\s*(\w+)/.exec(options?.getText() ?? '')?.[1];

  return {
    kind,
    member: prune({
      name: alias ?? member.name.getText(),
      type: signalValueType(type, kind, member, context),
      values:
        kind === 'output' ? undefined : literalValues(type, kind, member, context),
      required: required || undefined,
      default:
        kind === 'output' || required
          ? undefined
          : defaultText(call.arguments[0], context),
      twoWay: kind === 'model' || undefined,
      transform,
      ...docsOf(member),
    }),
  };
}

/** Members declared with @Input() or @Output(). */
function describeDecoratorMember(member, context) {
  const decorator = (ts.getDecorators(member) ?? [])
    .map((candidate) => candidate.expression)
    .find(
      (expression) =>
        ts.isCallExpression(expression) &&
        /^(Input|Output)$/.test(expression.expression.getText()),
    );
  if (!decorator) return undefined;

  const kind = decorator.expression.getText() === 'Output' ? 'output' : 'input';
  const argument = decorator.arguments[0];
  const alias =
    argument && ts.isStringLiteralLike(argument)
      ? argument.text
      : stringProperty(argument, 'alias');
  const required = /required:\s*true/.test(argument?.getText() ?? '');
  const { checker } = context;
  let type = checker.getTypeAtLocation(
    ts.isSetAccessor(member) ? member.parameters[0] : member,
  );
  if (kind === 'output') {
    type = checker.getTypeArguments(type)[0] ?? type;
  }
  return {
    kind,
    member: prune({
      name: alias ?? member.name.getText(),
      type: printType(type, member, context),
      values: kind === 'output' ? undefined : unionLiterals(type, member),
      required: required || undefined,
      default:
        kind === 'output' || required
          ? undefined
          : oneLine(member.initializer?.getText() ?? 'undefined'),
      ...docsOf(member),
    }),
  };
}

function signalTypeArgument(type, kind, member, { checker }) {
  if (kind === 'output') return checker.getTypeArguments(type)[0];
  // InputSignalWithTransform<Read, Write>: the write type is what a template
  // may bind, but the read type is the one worth documenting.
  const read = type.getCallSignatures()[0]?.getReturnType();
  return read;
}

function signalValueType(type, kind, member, context) {
  const value = signalTypeArgument(type, kind, member, context);
  if (!value) return 'unknown';
  const literals = value.aliasSymbol ? undefined : unionLiterals(value, member);
  if (!literals) return printType(value, member, context);
  const flags = value.types.reduce((all, part) => all | part.flags, 0);
  return [
    ...literals.map((literal) => `'${literal}'`),
    ...(flags & ts.TypeFlags.Null ? ['null'] : []),
    ...(flags & ts.TypeFlags.Undefined ? ['undefined'] : []),
  ].join(' | ');
}

function literalValues(type, kind, member, context) {
  const value = signalTypeArgument(type, kind, member, context);
  return value ? unionLiterals(value, member) : undefined;
}

/** The allowed string values of a union such as 'sm' | 'md' | undefined. */
function unionLiterals(type, member) {
  const members = type.isUnion() ? type.types : [type];
  const literals = members.filter((member) => member.isStringLiteral());
  const others = members.filter(
    (member) =>
      !member.isStringLiteral() &&
      !(member.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)),
  );
  if (literals.length < 2 || others.length > 0) return undefined;
  // TypeScript orders unions by internal type id, which shifts when unrelated
  // code changes. Use the order the author wrote.
  const written =
    type.aliasSymbol?.declarations?.[0]?.getText() ?? member.getText();
  const position = (value) => {
    const index = written.search(new RegExp(`['"]${escapeRegExp(value)}['"]`));
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  return literals
    .map((literal) => literal.value)
    .sort((a, b) => position(a) - position(b) || (a < b ? -1 : 1));
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function printType(type, node, { checker }) {
  return oneLine(
    checker.typeToString(
      type,
      node,
      ts.TypeFormatFlags.NoTruncation |
        ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope,
    ),
  ).replace(/import\("[^"]+"\)\./g, '');
}

/** Public properties of a service that have a description. */
function describeProperties(node, context) {
  return node.members
    .filter(
      (member) =>
        (ts.isPropertyDeclaration(member) || ts.isGetAccessor(member)) &&
        !isHidden(member) &&
        docsOf(member).description,
    )
    .map((member) =>
      prune({
        name: member.name.getText(),
        type: printType(
          context.checker.getTypeAtLocation(member),
          member,
          context,
        ),
        ...docsOf(member),
      }),
    );
}

function describeMethods(node, context, { onlyDocumented }) {
  const methods = [];
  for (const member of node.members) {
    if (!ts.isMethodDeclaration(member) || isHidden(member)) continue;
    const name = member.name.getText();
    if (LIFECYCLE_OR_FORMS.has(name)) continue;
    // Templates call public methods, so only documented ones count as API.
    const docs = docsOf(member);
    if (onlyDocumented && !docs.description) continue;
    const signature = context.checker.getSignatureFromDeclaration(member);
    methods.push(
      prune({
        name,
        signature: oneLine(
          context.checker.signatureToString(
            signature,
            member,
            ts.TypeFormatFlags.NoTruncation,
          ),
        ).replace(/import\("[^"]+"\)\./g, ''),
        ...docs,
      }),
    );
  }
  return methods;
}

/**
 * The default as the author wrote it, except that a localized text such as
 * `this.t.confirm` shows its English value.
 */
function defaultText(expression, { messages }) {
  if (!expression) return 'undefined';
  const key = /^this\.t\.(\w+)$/.exec(expression.getText())?.[1];
  return key && messages.has(key)
    ? messages.get(key)
    : oneLine(expression.getText());
}

function englishMessages(program) {
  const messages = new Map();
  const file = program
    .getSourceFiles()
    .find((candidate) => candidate.fileName.endsWith('/i18n/neural-messages.ts'));
  file?.forEachChild(function visit(node) {
    if (ts.isPropertyAssignment(node) && ts.isStringLiteralLike(node.initializer)) {
      messages.set(node.name.getText(), node.initializer.getText());
    }
    node.forEachChild(visit);
  });
  return messages;
}

/** What a component projects, and the attributes that it styles in its content. */
function contentSlots(template, metadata) {
  const slots = [];
  for (const match of template.matchAll(/<ng-content\b([^>]*)>/g)) {
    slots.push(/select="([^"]+)"/.exec(match[1])?.[1] ?? '*');
  }
  for (const [, attribute] of (metadata?.getText() ?? '').matchAll(
    /::ng-deep\s+(\[n[A-Z]\w*\])/g,
  )) {
    slots.push(attribute);
  }
  return [...new Set(slots)];
}

function angularDecorator(node) {
  for (const decorator of ts.getDecorators(node) ?? []) {
    const call = decorator.expression;
    if (!ts.isCallExpression(call)) continue;
    const name = call.expression.getText();
    if (/^(Component|Directive|Injectable)$/.test(name)) {
      return { name, metadata: call.arguments[0] };
    }
  }
  return undefined;
}

function stringProperty(object, name) {
  if (!object || !ts.isObjectLiteralExpression(object)) return undefined;
  const property = object.properties.find(
    (candidate) => candidate.name?.getText() === name,
  );
  const value = property?.initializer;
  if (!value) return undefined;
  if (ts.isStringLiteralLike(value)) return oneLineSelector(name, value.text);
  return ts.isTemplateExpression(value) ? value.getText() : undefined;
}

function oneLineSelector(name, text) {
  return name === 'selector' ? oneLine(text) : text;
}

function isHidden(member) {
  const flags = ts.getCombinedModifierFlags(member);
  return (
    Boolean(flags & (ts.ModifierFlags.Private | ts.ModifierFlags.Protected)) ||
    ts.isPrivateIdentifier(member.name) ||
    ts.getJSDocTags(member).some((tag) => tag.tagName.text === 'internal')
  );
}

function docsOf(node) {
  const docs = ts
    .getJSDocCommentsAndTags(node)
    .filter((candidate) => ts.isJSDoc(candidate));
  const description = docs
    .map((doc) => ts.getTextOfJSDocComment(doc.comment) ?? '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  const tags = ts.getJSDocTags(node);
  const tag = (name) => tags.find((candidate) => candidate.tagName.text === name);
  const deprecated = tag('deprecated');
  return prune({
    description: description || undefined,
    experimental: tag('experimental') ? true : undefined,
    // Exported for other components to use, not for apps.
    internal: tag('docsPrivate') ? true : undefined,
    deprecated: deprecated
      ? oneLine(ts.getTextOfJSDocComment(deprecated.comment) ?? '') || true
      : undefined,
  });
}

function sourceOf(node, { packageRoot }) {
  return relative(packageRoot, node.getSourceFile().fileName).replaceAll('\\', '/');
}

function oneLine(text) {
  return text.replace(/\s+/g, ' ').trim();
}

/** Drops undefined values and empty arrays other than inputs and outputs. */
function prune(object) {
  return Object.fromEntries(
    Object.entries(object).filter(
      ([key, value]) =>
        value !== undefined &&
        !(Array.isArray(value) && value.length === 0 && !/^(inputs|outputs)$/.test(key)),
    ),
  );
}
