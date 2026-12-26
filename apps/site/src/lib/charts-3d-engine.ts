import {
  mountNeuralChart3D,
  type NeuralChart3DBackend,
  type NeuralChart3DController,
  type NeuralChart3DPalette,
  type NeuralChart3DTheme,
  type NeuralChart3DType,
} from '../../../../packages/charts/src/webgl3d-engine';

export type Chart3DType = '3d-surface' | '3d-bar' | '3d-globe';
export type Chart3DTheme = NeuralChart3DTheme;
export type ChartPaletteId = NeuralChart3DPalette;

export interface Chart3DController {
  readonly backend: NeuralChart3DBackend;
  setType(type: Chart3DType): void;
  setTheme(theme: Chart3DTheme): void;
  setPalette(palette: ChartPaletteId): void;
  setStreaming(streaming: boolean): void;
  setAutoRotate(autoRotate: boolean): void;
  resetCamera(): void;
  getCanvas(): HTMLCanvasElement;
  resize(): void;
  dispose(): void;
}

function toEngineType(type: Chart3DType): NeuralChart3DType {
  if (type === '3d-bar') return 'bar';
  if (type === '3d-globe') return 'globe';
  return 'surface';
}

/**
 * Mounts the shared GPU-accelerated WebGL2 GLSL shader engine (with automatic
 * Canvas 2D fallback) used by `<n-chart-3d>` in `@neuralangular/angular-charts`.
 */
export function mountChart3D(
  container: HTMLElement,
  initialType: Chart3DType,
  initialTheme: Chart3DTheme,
  options?: { compact?: boolean; autoRotate?: boolean },
): Chart3DController {
  const inner: NeuralChart3DController = mountNeuralChart3D(
    container,
    toEngineType(initialType),
    initialTheme,
    {
      label: `Sample 3D ${toEngineType(initialType)}`,
      compact: options?.compact,
      autoRotate: options?.autoRotate ?? true,
      streaming: true,
    },
  );

  return {
    get backend() {
      return inner.backend;
    },
    setType(next: Chart3DType) {
      inner.setType(toEngineType(next));
    },
    setTheme(next: Chart3DTheme) {
      inner.setTheme(next);
    },
    setPalette(next: ChartPaletteId) {
      inner.setPalette(next);
    },
    setStreaming(next: boolean) {
      inner.setStreaming(next);
    },
    setAutoRotate(next: boolean) {
      inner.setAutoRotate(next);
    },
    resetCamera() {
      inner.resetCamera();
    },
    getCanvas() {
      return inner.getCanvas();
    },
    resize() {
      inner.resize();
    },
    dispose() {
      inner.dispose();
    },
  };
}
