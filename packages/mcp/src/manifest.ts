/** The `ai/manifest.json` that each Neural Angular package publishes. */
export interface ApiManifest {
  schemaVersion: number;
  package: string;
  declarations: ApiDeclaration[];
  services: ApiService[];
  types: ApiType[];
  symbols: ApiSymbol[];
}

interface Documented {
  name: string;
  description?: string;
  experimental?: boolean;
  /** Exported for other components to use, not for apps. */
  internal?: boolean;
  deprecated?: string | boolean;
}

export interface ApiInput extends Documented {
  type: string;
  values?: string[];
  required?: boolean;
  default?: string;
  twoWay?: boolean;
  transform?: string;
}

export interface ApiOutput extends Documented {
  type: string;
}

export interface ApiMethod extends Documented {
  signature: string;
}

export interface ApiDeclaration extends Documented {
  kind: 'component' | 'directive';
  selector: string;
  exportAs?: string;
  source: string;
  forms?: boolean;
  inputs: ApiInput[];
  outputs: ApiOutput[];
  methods?: ApiMethod[];
  slots?: string[];
  tokens?: string[];
}

export interface ApiProperty extends Documented {
  type: string;
}

export interface ApiService extends Documented {
  source: string;
  properties?: ApiProperty[];
  methods?: ApiMethod[];
}

export interface ApiType extends Documented {
  source: string;
  definition: string;
}

export interface ApiSymbol extends Documented {
  kind: 'class' | 'function' | 'constant';
  source: string;
  type?: string;
}

/** The manifest format that this server can read. */
export const SUPPORTED_SCHEMA = 1;

/** Every exported name of a package. */
export function exportedNames(manifest: ApiManifest): Set<string> {
  return new Set(
    [
      manifest.declarations,
      manifest.services,
      manifest.types,
      manifest.symbols,
    ].flatMap((entries) => entries.map(({ name }) => name)),
  );
}
