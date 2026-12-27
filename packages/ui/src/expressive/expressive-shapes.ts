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
    path: 'M50 16.8 A23.5 23.5 0 0 1 83.2 50 A23.5 23.5 0 0 1 50 83.2 A23.5 23.5 0 0 1 16.8 50 A23.5 23.5 0 0 1 50 16.8 Z',
  },
  flower: {
    name: 'flower',
    label: 'Scalloped Flower',
    path: 'M35.8 15.7 A14.5 14.5 0 0 1 64.2 15.7 A14.5 14.5 0 0 1 84.3 35.8 A14.5 14.5 0 0 1 84.3 64.2 A14.5 14.5 0 0 1 64.2 84.3 A14.5 14.5 0 0 1 35.8 84.3 A14.5 14.5 0 0 1 15.7 64.2 A14.5 14.5 0 0 1 15.7 35.8 A14.5 14.5 0 0 1 35.8 15.7 Z',
  },
  starburst: {
    name: 'starburst',
    label: 'Soft Starburst',
    path: 'M50 3 C54.1 3 56.3 14.4 59.3 15.2 C62.3 16.1 69.9 7.2 73.5 9.3 C77.1 11.3 73.2 22.3 75.4 24.6 C77.7 26.8 88.7 22.9 90.7 26.5 C92.8 30.1 83.9 37.7 84.8 40.7 C85.6 43.7 97 45.9 97 50 C97 54.1 85.6 56.3 84.8 59.3 C83.9 62.3 92.8 69.9 90.7 73.5 C88.7 77.1 77.7 73.2 75.4 75.4 C73.2 77.7 77.1 88.7 73.5 90.7 C69.9 92.8 62.3 83.9 59.3 84.8 C56.3 85.6 54.1 97 50 97 C45.9 97 43.7 85.6 40.7 84.8 C37.7 83.9 30.1 92.8 26.5 90.7 C22.9 88.7 26.8 77.7 24.6 75.4 C22.3 73.2 11.3 77.1 9.3 73.5 C7.2 69.9 16.1 62.3 15.2 59.3 C14.4 56.3 3 54.1 3 50 C3 45.9 14.4 43.7 15.2 40.7 C16.1 37.7 7.2 30.1 9.3 26.5 C11.3 22.9 22.3 26.8 24.6 24.6 C26.8 22.3 22.9 11.3 26.5 9.3 C30.1 7.2 37.7 16.1 40.7 15.2 C43.7 14.4 45.9 3 50 3 Z',
  },
  cookie: {
    name: 'cookie',
    label: '6-Sided Cookie',
    path: 'M50 2.8 C58.2 2.8 64.2 11.1 70.4 14.7 C76.6 18.2 86.8 19.3 90.9 26.4 C95 33.5 90.8 42.9 90.8 50 C90.8 57.1 95 66.5 90.9 73.6 C86.8 80.7 76.6 81.8 70.4 85.3 C64.2 88.9 58.2 97.2 50 97.2 C41.8 97.2 35.8 88.9 29.6 85.3 C23.4 81.8 13.2 80.7 9.1 73.6 C5 66.5 9.2 57.1 9.2 50 C9.2 42.9 5 33.5 9.1 26.4 C13.2 19.3 23.4 18.2 29.6 14.7 C35.8 11.1 41.8 2.8 50 2.8 Z',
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
