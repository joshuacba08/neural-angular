export type PackageId = 'ui' | 'charts' | 'flow' | 'editor' | 'scheduler' | 'mobile';

export interface PackageSetup {
  name: string;
  label: string;
  /** Global stylesheets that the app must import. */
  styles: readonly string[];
  /** Functions that the app must call in its providers. */
  providers: readonly string[];
}

export const PACKAGES: Record<PackageId, PackageSetup> = {
  ui: {
    name: '@neuralangular/angular-ui',
    label: 'Angular UI',
    styles: ['@neuralangular/angular-ui/styles'],
    providers: [
      'provideNeuralTheme',
      'provideNeuralIcons',
      'provideNeuralOverlay',
    ],
  },
  charts: {
    name: '@neuralangular/angular-charts',
    label: 'Angular Charts',
    styles: [],
    providers: [],
  },
  flow: {
    name: '@neuralangular/angular-flow',
    label: 'Angular Flow',
    styles: ['@neuralangular/angular-flow/styles'],
    providers: [],
  },
  editor: {
    name: '@neuralangular/angular-editor',
    label: 'Angular Editor',
    styles: [
      'katex/dist/katex.min.css',
      '@neuralangular/angular-editor/styles',
    ],
    providers: [],
  },
  scheduler: {
    name: '@neuralangular/angular-scheduler',
    label: 'Angular Scheduler',
    styles: ['@neuralangular/angular-scheduler/styles'],
    providers: [],
  },
  mobile: {
    name: '@neuralangular/angular-mobile',
    label: 'Angular Mobile',
    styles: [],
    providers: ['provideNeuralMobile'],
  },
};
