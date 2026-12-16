// The public API of @neuralangular/angular-ui, generated from its source with
// `pnpm ui:manifest`. Do not write API tables by hand: add the description to
// the JSDoc of the input or output instead.
import manifest from '../../../../packages/ui/ai/manifest.json';
import type { ComponentEntry } from './components-catalog';

export interface UiInput {
  name: string;
  type: string;
  description?: string;
  default?: string;
  values?: string[];
  required?: boolean;
  twoWay?: boolean;
  deprecated?: string | boolean;
}

export interface UiOutput {
  name: string;
  type: string;
  description?: string;
  deprecated?: string | boolean;
}

export interface UiMethod {
  name: string;
  signature: string;
  description?: string;
}

export interface UiDeclaration {
  name: string;
  kind: 'component' | 'directive';
  selector: string;
  source: string;
  description?: string;
  experimental?: boolean;
  internal?: boolean;
  inputs: UiInput[];
  outputs: UiOutput[];
  methods?: UiMethod[];
}

const declarations = manifest.declarations as UiDeclaration[];

/** The components and directives of a catalog entry, with the main one first. */
export function uiApiOf(
  entry: Pick<ComponentEntry, 'symbol' | 'sourceDir'>,
): UiDeclaration[] {
  const folder = `${entry.sourceDir.replace('packages/ui/', '')}/`;
  return declarations
    .filter(({ source, internal }) => source.startsWith(folder) && !internal)
    .sort(
      (a, b) =>
        Number(b.name === entry.symbol) - Number(a.name === entry.symbol),
    );
}
