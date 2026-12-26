/** Expressive geometric and organic shape identifiers for `<n-shape>` and `<n-morph-loader>`. */
export type NExpressiveShapeName =
  | 'squircle'
  | 'pill'
  | 'clover'
  | 'flower'
  | 'starburst'
  | 'cookie'
  | 'diamond'
  | 'arch';

/** Metadata and normalized `0 0 100 100` SVG path for each Neural Expressive shape. */
export interface NExpressiveShapeSpec {
  readonly name: NExpressiveShapeName;
  readonly label: string;
  readonly path: string;
}

/** Curated catalog of 8 expressive SVG silhouettes on a `100x100` coordinate grid. */
export const NEURAL_EXPRESSIVE_SHAPES: Record<
  NExpressiveShapeName,
  NExpressiveShapeSpec
> = {
  squircle: {
    name: 'squircle',
    label: 'Squircle',
    path: 'M50 4 C82 4 96 18 96 50 C96 82 82 96 50 96 C18 96 4 82 4 50 C4 18 18 4 50 4 Z',
  },
  pill: {
    name: 'pill',
    label: 'Soft Pill',
    path: 'M32 14 H68 C85 14 96 29 96 50 C96 71 85 86 68 86 H32 C15 86 4 71 4 50 C4 29 15 14 32 14 Z',
  },
  clover: {
    name: 'clover',
    label: '4-Leaf Clover',
    path: 'M50 8 C64 2 84 14 82 32 C98 34 98 66 82 68 C84 86 64 98 50 92 C36 98 16 86 18 68 C2 66 2 34 18 32 C16 14 36 2 50 8 Z',
  },
  flower: {
    name: 'flower',
    label: 'Scalloped Flower',
    path: 'M50 4 C59 4 64 12 72 10 C80 8 88 16 86 24 C84 32 96 37 96 50 C96 63 84 68 86 76 C88 84 80 92 72 90 C64 88 59 96 50 96 C41 96 36 88 28 90 C20 92 12 84 14 76 C16 68 4 63 4 50 C4 37 16 32 14 24 C12 16 20 8 28 10 C36 12 41 4 50 4 Z',
  },
  starburst: {
    name: 'starburst',
    label: 'Soft Starburst',
    path: 'M50 3 L61 20 L80 12 L78 32 L97 41 L83 56 L92 74 L72 76 L67 96 L50 85 L33 96 L28 76 L8 74 L17 56 L3 41 L22 32 L20 12 L39 20 Z',
  },
  cookie: {
    name: 'cookie',
    label: '6-Sided Cookie',
    path: 'M50 5 C61 5 66 14 76 17 C86 20 94 29 92 40 C90 50 96 59 90 69 C84 79 73 82 65 89 C57 96 43 96 35 89 C27 82 16 79 10 69 C4 59 10 50 8 40 C6 29 14 20 24 17 C34 14 39 5 50 5 Z',
  },
  diamond: {
    name: 'diamond',
    label: 'Soft Diamond',
    path: 'M50 4 C58 4 96 42 96 50 C96 58 58 96 50 96 C42 96 4 58 4 50 C4 42 42 4 50 4 Z',
  },
  arch: {
    name: 'arch',
    label: 'Expressive Arch',
    path: 'M50 4 C76 4 92 22 92 50 V84 C92 91 86 96 78 96 H22 C14 96 8 91 8 84 V50 C8 22 24 4 50 4 Z',
  },
};

/** Ordered list of all built-in Neural Expressive shapes. */
export const NEURAL_EXPRESSIVE_SHAPE_LIST: readonly NExpressiveShapeSpec[] =
  Object.values(NEURAL_EXPRESSIVE_SHAPES);
