/** Supported 3D chart scene types rendered by `<n-chart-3d>` and the WebGL2 engine. */
export type NeuralChart3DType = 'surface' | 'bar' | 'globe';

/** Supported color palettes for 3D charts. */
export type NeuralChart3DPalette = 'neural' | 'emerald' | 'sunset' | 'mono';

/** Resolved color scheme for 3D rendering. */
export type NeuralChart3DTheme = 'dark' | 'light';

/** Active rendering backend selected at runtime. */
export type NeuralChart3DBackend = 'webgl2' | 'canvas2d';

/** A place of the globe. */
export interface NeuralChart3DPlace {
  readonly label: string;
  /** Latitude, from -90 to 90. */
  readonly lat: number;
  /** Longitude, from -180 to 180. */
  readonly lon: number;
  readonly value?: number;
}

/** Data of a 3D chart. Without it, the chart shows a sample shape. */
export interface NeuralChart3DData {
  /** Rows of values, for the surface and the bars. */
  readonly values?: readonly (readonly (number | null)[])[];
  /** Places of the globe. */
  readonly places?: readonly NeuralChart3DPlace[];
  /** Lines of the globe, as positions in `places`. */
  readonly routes?: readonly (readonly [number, number])[];
}

/** The value under the pointer, with its position in the chart in pixels. */
export interface NeuralChart3DHover {
  /** Position in `places`, or `row * columns + column`. */
  readonly index: number;
  readonly x: number;
  readonly y: number;
}

/** Options accepted when mounting a 3D chart canvas. */
export interface NeuralChart3DMountOptions {
  readonly compact?: boolean;
  readonly autoRotate?: boolean;
  readonly streaming?: boolean;
  readonly palette?: NeuralChart3DPalette;
  readonly data?: NeuralChart3DData | null;
  /** Accessible name, if the container has none. */
  readonly label?: string;
  /** Runs when the pointer enters or leaves a value of `data`. */
  readonly onHover?: (hover: NeuralChart3DHover | null) => void;
}

/** Imperative controller returned by `mountNeuralChart3D`. */
export interface NeuralChart3DController {
  readonly backend: NeuralChart3DBackend;
  setType(type: NeuralChart3DType): void;
  setTheme(theme: NeuralChart3DTheme): void;
  setPalette(palette: NeuralChart3DPalette): void;
  setStreaming(streaming: boolean): void;
  setAutoRotate(autoRotate: boolean): void;
  setData(data: NeuralChart3DData | null): void;
  resetCamera(): void;
  getCanvas(): HTMLCanvasElement;
  resize(): void;
  dispose(): void;
}

const PALETTE_STOPS: Record<NeuralChart3DPalette, readonly [number, number, number][]> = {
  neural: [
    [0.02, 0.71, 0.83],
    [0.26, 0.52, 0.96],
    [0.48, 0.36, 0.96],
    [0.85, 0.27, 0.94],
    [0.96, 0.25, 0.37],
  ],
  emerald: [
    [0.05, 0.58, 0.53],
    [0.06, 0.73, 0.51],
    [0.02, 0.71, 0.83],
    [0.22, 0.74, 0.97],
    [0.52, 0.8, 0.09],
  ],
  sunset: [
    [0.98, 0.75, 0.14],
    [0.98, 0.45, 0.09],
    [0.96, 0.25, 0.37],
    [0.85, 0.27, 0.94],
    [0.48, 0.36, 0.96],
  ],
  mono: [
    [0.39, 0.45, 0.55],
    [0.58, 0.64, 0.72],
    [0.51, 0.55, 0.97],
    [0.78, 0.82, 1.0],
    [0.97, 0.98, 0.99],
  ],
};

function sampleRgb01(
  t: number,
  stops: readonly [number, number, number][],
): [number, number, number] {
  const c = Math.max(0, Math.min(1, t));
  const scaled = c * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(scaled));
  const f = scaled - i;
  const a = stops[i];
  const b = stops[i + 1];
  return [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ];
}

// ── Minimal 4x4 Column-Major Matrix Helpers ──
function mat4Perspective(fovRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);
}

function mat4Multiply(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      out[col * 4 + row] =
        a[0 * 4 + row] * b[col * 4 + 0] +
        a[1 * 4 + row] * b[col * 4 + 1] +
        a[2 * 4 + row] * b[col * 4 + 2] +
        a[3 * 4 + row] * b[col * 4 + 3];
    }
  }
  return out;
}

function mat4OrbitView(yaw: number, pitch: number, dist: number): Float32Array {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  const rotY = new Float32Array([
    cy, 0, -sy, 0,
    0, 1, 0, 0,
    sy, 0, cy, 0,
    0, 0, 0, 1,
  ]);
  const rotX = new Float32Array([
    1, 0, 0, 0,
    0, cp, sp, 0,
    0, -sp, cp, 0,
    0, 0, 0, 1,
  ]);
  const trans = new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, -dist, 1,
  ]);
  return mat4Multiply(trans, mat4Multiply(rotX, rotY));
}

// ── GLSL ES 3.00 Shaders (Blinn-Phong + Fresnel Rim Lighting) ──
const LIT_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aColor;
uniform mat4 uMvp;
uniform mat4 uView;
out vec3 vNormal;
out vec3 vColor;
out vec3 vViewPos;
void main() {
  vec4 viewPos = uView * vec4(aPosition, 1.0);
  vViewPos = viewPos.xyz;
  vNormal = normalize(mat3(uView) * aNormal);
  vColor = aColor;
  gl_Position = uMvp * vec4(aPosition, 1.0);
}`;

const LIT_FS = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vColor;
in vec3 vViewPos;
uniform float uAmbient;
uniform float uFresnel;
out vec4 outColor;
void main() {
  vec3 N = normalize(gl_FrontFacing ? vNormal : -vNormal);
  vec3 L1 = normalize(vec3(0.55, 0.82, 0.65));
  vec3 L2 = normalize(vec3(-0.7, 0.3, -0.45));
  vec3 V = normalize(-vViewPos);
  vec3 H = normalize(L1 + V);

  float diff1 = max(dot(N, L1), 0.0);
  float diff2 = max(dot(N, L2), 0.0) * 0.35;
  float spec = pow(max(dot(N, H), 0.0), 36.0) * 0.42;
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6) * uFresnel;

  vec3 lit = vColor * (uAmbient + diff1 * 0.72 + diff2) + vec3(spec) + vColor * rim;
  outColor = vec4(lit, 0.96);
}`;

const LINE_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec4 aColor;
uniform mat4 uMvp;
uniform float uPointSize;
out vec4 vColor;
void main() {
  vColor = aColor;
  gl_PointSize = uPointSize;
  gl_Position = uMvp * vec4(aPosition, 1.0);
}`;

const LINE_FS = `#version 300 es
precision highp float;
in vec4 vColor;
uniform bool uRoundPoint;
out vec4 outColor;
void main() {
  if (uRoundPoint) {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float glow = smoothstep(0.5, 0.1, d);
    outColor = vec4(vColor.rgb * (1.0 + glow * 0.45), vColor.a * glow);
  } else {
    outColor = vColor;
  }
}`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

const GLOBE_NODES = [
  { lat: 38, lon: -77 },
  { lat: 37, lon: -122 },
  { lat: 53, lon: -6 },
  { lat: 50, lon: 8 },
  { lat: 35, lon: 139 },
  { lat: 1, lon: 103 },
  { lat: -33, lon: 151 },
  { lat: -23, lon: -46 },
] as const;

const GLOBE_ARCS: readonly [number, number][] = [
  [0, 2], [0, 3], [0, 1], [0, 7], [2, 3], [3, 4], [3, 5], [1, 4], [4, 5], [5, 6], [2, 7],
];

function latLonToXyz(latDeg: number, lonDeg: number, r: number): [number, number, number] {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  return [r * Math.cos(lat) * Math.sin(lon), r * Math.sin(lat), r * Math.cos(lat) * Math.cos(lon)];
}

function surfaceY(u: number, v: number, phase: number): number {
  const r = Math.hypot(u, v);
  const wave = Math.cos(r * 3.1 - phase * 1.45) * Math.exp(-r * 0.42) * 0.82;
  const ridge = Math.sin(u * 1.9 + phase * 0.7) * Math.cos(v * 1.7 - phase * 0.5) * 0.34;
  return wave + ridge;
}

/** Size of the floor of the surface and the bars, from the center. */
const FLOOR_SPAN = 1.65;

type Matrix = readonly (readonly (number | null)[])[];

/** The values as rows with the same length, and the range that they need. */
function readMatrix(values: Matrix) {
  const rows = values.length;
  const cols = Math.max(0, ...values.map((row) => row.length));
  let min = Infinity;
  let max = -Infinity;
  for (const row of values) {
    for (const value of row) {
      if (value === null || !Number.isFinite(value)) continue;
      min = Math.min(min, value);
      max = Math.max(max, value);
    }
  }
  if (min > max) min = max = 0;
  const at = (r: number, c: number): number | null => {
    const value = values[r]?.[c];
    return value === undefined || value === null || !Number.isFinite(value) ? null : value;
  };
  return { rows, cols, min, max, at };
}

/** Height of a surface of data between its points. */
function dataHeight(values: Matrix): (x: number, z: number) => number {
  const { rows, cols, min, max, at } = readMatrix(values);
  const range = max - min || 1;
  const height = (r: number, c: number) => -0.62 + (((at(r, c) ?? min) - min) / range) * 1.35;
  const locate = (position: number, count: number): [number, number, number] => {
    const p = Math.max(0, Math.min(1, (position + FLOOR_SPAN) / (2 * FLOOR_SPAN))) * (count - 1);
    const low = Math.min(count - 1, Math.floor(p));
    return [low, Math.min(count - 1, low + 1), p - low];
  };
  return (x, z) => {
    const [c0, c1, fc] = locate(x, cols);
    const [r0, r1, fr] = locate(z, rows);
    const near = height(r0, c0) * (1 - fc) + height(r0, c1) * fc;
    const far = height(r1, c0) * (1 - fc) + height(r1, c1) * fc;
    return near * (1 - fr) + far * fr;
  };
}

/** Divides the cells of the data, so that each point of them is a corner. */
function divisions(count: number, detail: number): number {
  const cells = Math.max(1, count - 1);
  return Math.min(120, cells * Math.max(1, Math.round(detail / cells)));
}

function buildSurfaceGeometry(
  nx: number,
  nz: number,
  heightAt: (x: number, z: number) => number,
  stops: readonly [number, number, number][],
): Float32Array {
  const span = FLOOR_SPAN;
  const eps = 0.04;
  const verts = new Float32Array(nx * nz * 6 * 9);
  let ptr = 0;

  const samplePoint = (i: number, j: number) => {
    const x = -span + (2 * span * i) / nx;
    const z = -span + (2 * span * j) / nz;
    const y = heightAt(x, z);
    const dx = (heightAt(x + eps, z) - heightAt(x - eps, z)) / (2 * eps);
    const dz = (heightAt(x, z + eps) - heightAt(x, z - eps)) / (2 * eps);
    const len = Math.hypot(-dx, 1, -dz) || 1;
    const [r, g, b] = sampleRgb01((y + 0.85) / 1.85, stops);
    return [x, y, z, -dx / len, 1 / len, -dz / len, r, g, b] as const;
  };

  const grid: (readonly number[])[][] = [];
  for (let i = 0; i <= nx; i++) {
    const row = [];
    for (let j = 0; j <= nz; j++) row.push(samplePoint(i, j));
    grid.push(row);
  }

  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const a = grid[i][j];
      const b = grid[i + 1][j];
      const c = grid[i + 1][j + 1];
      const d = grid[i][j + 1];
      for (const v of [a, b, c, a, c, d]) {
        for (let k = 0; k < 9; k++) verts[ptr++] = v[k];
      }
    }
  }
  return verts;
}

/** Values of the sample bars. */
function sampleBars(phase: number): number[][] {
  return Array.from({ length: 7 }, (_, r) =>
    Array.from({ length: 7 }, (_, c) => {
      const base = 0.25 + 0.62 * Math.abs(Math.sin(r * 0.65 + c * 0.45 + phase * 0.65));
      return Math.min(1.55, base + (r === 3 && c === 4 ? 0.48 : 0));
    }),
  );
}

const BAR_FLOOR = -0.68;
const BAR_HEIGHT = 1.55;

/** Where each bar goes. `scale` is the height of one unit. */
function layoutBars(values: Matrix, scale?: number) {
  const { rows, cols, min, max, at } = readMatrix(values);
  const low = Math.min(0, min);
  const unit = scale ?? BAR_HEIGHT / (Math.max(0, max) - low || 1);
  const step = 2.94 / Math.max(rows, cols, 4);
  const zero = BAR_FLOOR - low * unit;
  return {
    rows,
    cols,
    step,
    zero,
    range: Math.max(0, max) - low || 1,
    low,
    unit,
    at,
    x: (c: number) => (c - (cols - 1) / 2) * step,
    z: (r: number) => (r - (rows - 1) / 2) * step,
  };
}

function buildBarsGeometry(
  values: Matrix,
  stops: readonly [number, number, number][],
  scale?: number,
): Float32Array {
  const layout = layoutBars(values, scale);
  const { rows, cols } = layout;
  const half = layout.step * 0.34;
  // 5 visible faces per bar * 2 tris * 3 verts * 9 floats
  const verts = new Float32Array(rows * cols * 30 * 9);
  let ptr = 0;

  const pushQuad = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    n: [number, number, number],
    col: [number, number, number],
  ) => {
    for (const p of [p0, p1, p2, p0, p2, p3]) {
      verts[ptr++] = p[0]; verts[ptr++] = p[1]; verts[ptr++] = p[2];
      verts[ptr++] = n[0]; verts[ptr++] = n[1]; verts[ptr++] = n[2];
      verts[ptr++] = col[0]; verts[ptr++] = col[1]; verts[ptr++] = col[2];
    }
  };

  for (let r = 0; r < rows; r++) {
    for (let cIdx = 0; cIdx < cols; cIdx++) {
      const value = layout.at(r, cIdx);
      if (value === null) continue;
      const x = layout.x(cIdx);
      const z = layout.z(r);
      const end = layout.zero + value * layout.unit;
      const y0 = Math.min(layout.zero, end);
      // A zero is still a thin tile.
      const y1 = Math.max(layout.zero, end, y0 + 0.012);
      const share = scale ? (value * scale) / BAR_HEIGHT : (value - layout.low) / layout.range;
      const col = sampleRgb01(share, stops);

      const t0: [number, number, number] = [x - half, y1, z - half];
      const t1: [number, number, number] = [x + half, y1, z - half];
      const t2: [number, number, number] = [x + half, y1, z + half];
      const t3: [number, number, number] = [x - half, y1, z + half];
      const b0: [number, number, number] = [x - half, y0, z - half];
      const b1: [number, number, number] = [x + half, y0, z - half];
      const b2: [number, number, number] = [x + half, y0, z + half];
      const b3: [number, number, number] = [x - half, y0, z + half];

      pushQuad(t0, t3, t2, t1, [0, 1, 0], col);
      pushQuad(b0, b1, t1, t0, [0, 0, -1], col);
      pushQuad(b1, b2, t2, t1, [1, 0, 0], col);
      pushQuad(b2, b3, t3, t2, [0, 0, 1], col);
      pushQuad(b3, b0, t0, t3, [-1, 0, 0], col);
    }
  }
  return verts.subarray(0, ptr);
}

function buildSphereGeometry(
  latSteps: number,
  lonSteps: number,
  radius: number,
  stops: readonly [number, number, number][],
): Float32Array {
  const verts = new Float32Array(latSteps * lonSteps * 6 * 9);
  let ptr = 0;
  for (let i = 0; i < latSteps; i++) {
    const lat0 = -Math.PI / 2 + (Math.PI * i) / latSteps;
    const lat1 = -Math.PI / 2 + (Math.PI * (i + 1)) / latSteps;
    for (let j = 0; j < lonSteps; j++) {
      const lon0 = (2 * Math.PI * j) / lonSteps;
      const lon1 = (2 * Math.PI * (j + 1)) / lonSteps;
      const pt = (la: number, lo: number) => {
        const nx = Math.cos(la) * Math.sin(lo);
        const ny = Math.sin(la);
        const nz = Math.cos(la) * Math.cos(lo);
        const [r, g, b] = sampleRgb01((ny + 1) * 0.4 + 0.1, stops);
        return [nx * radius, ny * radius, nz * radius, nx, ny, nz, r * 0.45, g * 0.48, b * 0.62] as const;
      };
      const a = pt(lat0, lon0);
      const b = pt(lat0, lon1);
      const c = pt(lat1, lon1);
      const d = pt(lat1, lon0);
      for (const v of [a, b, c, a, c, d]) {
        for (let k = 0; k < 9; k++) verts[ptr++] = v[k];
      }
    }
  }
  return verts;
}

function buildFloorGridLines(y: number, span: number, divisions: number, rgba: [number, number, number, number]): Float32Array {
  const out: number[] = [];
  for (let i = 0; i <= divisions; i++) {
    const p = -span + (2 * span * i) / divisions;
    out.push(p, y, -span, ...rgba, p, y, span, ...rgba);
    out.push(-span, y, p, ...rgba, span, y, p, ...rgba);
  }
  return new Float32Array(out);
}

function buildGlobeLinesAndPackets(
  radius: number,
  phase: number,
  stops: readonly [number, number, number][],
  gridRgba: [number, number, number, number],
  places: readonly { lat: number; lon: number }[],
  routes: readonly (readonly [number, number])[],
): { lines: Float32Array; points: Float32Array } {
  const lineData: number[] = [];
  const pointData: number[] = [];

  // Lat/lon wireframe slightly above sphere surface
  const wr = radius * 1.008;
  for (let lat = -60; lat <= 60; lat += 30) {
    for (let lon = 0; lon < 360; lon += 12) {
      const a = latLonToXyz(lat, lon, wr);
      const b = latLonToXyz(lat, lon + 12, wr);
      lineData.push(...a, ...gridRgba, ...b, ...gridRgba);
    }
  }
  for (let lon = 0; lon < 180; lon += 30) {
    for (let lat = -90; lat < 90; lat += 12) {
      const a = latLonToXyz(lat, lon, wr);
      const b = latLonToXyz(lat + 12, lon, wr);
      lineData.push(...a, ...gridRgba, ...b, ...gridRgba);
    }
  }

  // Curved telemetry arcs + animated packets
  for (let idx = 0; idx < routes.length; idx++) {
    const from = places[routes[idx][0]];
    const to = places[routes[idx][1]];
    if (!from || !to) continue;
    const a = latLonToXyz(from.lat, from.lon, radius * 1.01);
    const b = latLonToXyz(to.lat, to.lon, radius * 1.01);
    const mx = (a[0] + b[0]) * 0.5;
    const my = (a[1] + b[1]) * 0.5;
    const mz = (a[2] + b[2]) * 0.5;
    const mLen = Math.hypot(mx, my, mz) || 1;
    const lift = radius * 1.38;
    const cx = (mx / mLen) * lift;
    const cy = (my / mLen) * lift;
    const cz = (mz / mLen) * lift;

    const [cr, cg, cb] = sampleRgb01(idx / routes.length, stops);
    const steps = 22;
    let prev = a;
    const pktStep = Math.floor(((phase * 0.38 + idx * 0.17) % 1) * steps);
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const omt = 1 - t;
      const cur: [number, number, number] = [
        omt * omt * a[0] + 2 * omt * t * cx + t * t * b[0],
        omt * omt * a[1] + 2 * omt * t * cy + t * t * b[1],
        omt * omt * a[2] + 2 * omt * t * cz + t * t * b[2],
      ];
      lineData.push(...prev, cr, cg, cb, 0.85, ...cur, cr, cg, cb, 0.85);
      if (s === pktStep) {
        pointData.push(...cur, 1.0, 0.92, 0.98, 1.0);
      }
      prev = cur;
    }
  }

  // Edge POP nodes
  for (let i = 0; i < places.length; i++) {
    const pos = latLonToXyz(places[i].lat, places[i].lon, radius * 1.025);
    const [r, g, b] = sampleRgb01(i / places.length, stops);
    pointData.push(...pos, r, g, b, 1.0);
  }

  return { lines: new Float32Array(lineData), points: new Float32Array(pointData) };
}

const GLOBE_RADIUS = 1.38;

interface Gpu {
  gl: WebGL2RenderingContext;
  lit: WebGLProgram;
  line: WebGLProgram;
  litVao: WebGLVertexArrayObject;
  lineVao: WebGLVertexArrayObject;
  litBuf: WebGLBuffer;
  lineBuf: WebGLBuffer;
}

function createGpu(canvas: HTMLCanvasElement): Gpu | null {
  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;
  const lit = createProgram(gl, LIT_VS, LIT_FS);
  const line = createProgram(gl, LINE_VS, LINE_FS);
  const litBuf = gl.createBuffer();
  const lineBuf = gl.createBuffer();
  const litVao = gl.createVertexArray();
  const lineVao = gl.createVertexArray();
  if (!lit || !line || !litBuf || !lineBuf || !litVao || !lineVao) return null;

  gl.bindVertexArray(litVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, litBuf);
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12);
  }
  gl.bindVertexArray(lineVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
  gl.bindVertexArray(null);
  return { gl, lit, line, litVao, lineVao, litBuf, lineBuf };
}

/** Everything that a renderer needs for one frame. */
interface Scene {
  mvp: Float32Array;
  view: Float32Array;
  distance: number;
  mesh: Float32Array;
  /** Whether the mesh is not the one of the frame before. */
  meshChanged: boolean;
  lines: Float32Array;
  points: Float32Array;
  pointSize: number;
  light: boolean;
  globe: boolean;
}

function drawWithGpu(gpu: Gpu, canvas: HTMLCanvasElement, scene: Scene): void {
  const { gl, lit, line } = gpu;
  gl.viewport(0, 0, canvas.width, canvas.height);
  if (scene.light) gl.clearColor(0.968, 0.973, 0.992, 1);
  else gl.clearColor(0.039, 0.043, 0.086, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  // 1. Lit 3D mesh (Surface, Bars, or Globe sphere)
  gl.useProgram(lit);
  gl.uniformMatrix4fv(gl.getUniformLocation(lit, 'uMvp'), false, scene.mvp);
  gl.uniformMatrix4fv(gl.getUniformLocation(lit, 'uView'), false, scene.view);
  gl.uniform1f(gl.getUniformLocation(lit, 'uAmbient'), scene.light ? 0.42 : 0.28);
  gl.uniform1f(gl.getUniformLocation(lit, 'uFresnel'), scene.globe ? 0.95 : 0.28);
  gl.bindVertexArray(gpu.litVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gpu.litBuf);
  if (scene.meshChanged) gl.bufferData(gl.ARRAY_BUFFER, scene.mesh, gl.DYNAMIC_DRAW);
  gl.drawArrays(gl.TRIANGLES, 0, scene.mesh.length / 9);

  // 2. Lines / Floor Grid / Globe Arcs & GPU Points
  gl.useProgram(line);
  gl.uniformMatrix4fv(gl.getUniformLocation(line, 'uMvp'), false, scene.mvp);
  gl.bindVertexArray(gpu.lineVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gpu.lineBuf);
  gl.uniform1i(gl.getUniformLocation(line, 'uRoundPoint'), 0);
  gl.uniform1f(gl.getUniformLocation(line, 'uPointSize'), 1);
  gl.bufferData(gl.ARRAY_BUFFER, scene.lines, gl.DYNAMIC_DRAW);
  gl.drawArrays(gl.LINES, 0, scene.lines.length / 7);
  if (scene.points.length > 0) {
    gl.uniform1i(gl.getUniformLocation(line, 'uRoundPoint'), 1);
    gl.uniform1f(gl.getUniformLocation(line, 'uPointSize'), scene.pointSize);
    gl.bufferData(gl.ARRAY_BUFFER, scene.points, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.POINTS, 0, scene.points.length / 7);
  }
  gl.bindVertexArray(null);
}

function transform(m: Float32Array, x: number, y: number, z: number): [number, number, number, number] {
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
    m[3] * x + m[7] * y + m[11] * z + m[15],
  ];
}

/** Draws the same scene without WebGL2, from the farthest triangle to the nearest one. */
function drawWithCanvas(ctx: CanvasRenderingContext2D, scene: Scene): void {
  const { width, height } = ctx.canvas;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = scene.light ? '#f7f8fd' : '#0a0b16';
  ctx.fillRect(0, 0, width, height);
  ctx.lineJoin = 'round';
  const project = (x: number, y: number, z: number) => {
    const p = transform(scene.mvp, x, y, z);
    return { x: (p[0] / p[3] + 1) * 0.5 * width, y: (1 - p[1] / p[3]) * 0.5 * height, w: p[3] };
  };
  const css = (rgb: ArrayLike<number>, at: number, alpha = 1, shade = 1) =>
    `rgba(${[0, 1, 2].map((i) => Math.round(Math.min(1, rgb[at + i] * shade) * 255)).join()},${alpha})`;
  const isBehindGlobe = (x: number, y: number, z: number) => {
    const p = transform(scene.view, x, y, z);
    return scene.globe && p[2] < -scene.distance && Math.hypot(p[0], p[1]) < GLOBE_RADIUS;
  };
  const drawLines = () => {
    const { lines } = scene;
    ctx.lineWidth = width / 600;
    for (let i = 0; i < lines.length; i += 14) {
      if (isBehindGlobe(lines[i], lines[i + 1], lines[i + 2])) continue;
      const a = project(lines[i], lines[i + 1], lines[i + 2]);
      const b = project(lines[i + 7], lines[i + 8], lines[i + 9]);
      ctx.strokeStyle = css(lines, i + 3, lines[i + 6]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  };
  if (!scene.globe) drawLines();

  const { mesh, view } = scene;
  const triangles: { depth: number; at: number }[] = [];
  for (let at = 0; at < mesh.length; at += 27) {
    let depth = 0;
    for (let v = 0; v < 27; v += 9) {
      depth += transform(scene.mvp, mesh[at + v], mesh[at + v + 1], mesh[at + v + 2])[3];
    }
    triangles.push({ depth, at });
  }
  triangles.sort((a, b) => b.depth - a.depth);
  const ambient = scene.light ? 0.55 : 0.42;
  for (const { at } of triangles) {
    const [nx, ny, nz] = [mesh[at + 3], mesh[at + 4], mesh[at + 5]];
    // The same light as in the shader, turned with the camera.
    const facing =
      (view[0] * nx + view[4] * ny + view[8] * nz) * 0.47 +
      (view[1] * nx + view[5] * ny + view[9] * nz) * 0.69 +
      (view[2] * nx + view[6] * ny + view[10] * nz) * 0.55;
    ctx.fillStyle = css(mesh, at + 6, 1, ambient + Math.max(0, facing) * 0.72);
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let v = 0; v < 27; v += 9) {
      const p = project(mesh[at + v], mesh[at + v + 1], mesh[at + v + 2]);
      if (v === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (scene.globe) drawLines();
  const { points } = scene;
  for (let i = 0; i < points.length; i += 7) {
    if (isBehindGlobe(points[i], points[i + 1], points[i + 2])) continue;
    const p = project(points[i], points[i + 1], points[i + 2]);
    ctx.fillStyle = css(points, i + 3);
    ctx.beginPath();
    ctx.arc(p.x, p.y, scene.pointSize * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }
}

const MIN_ZOOM = 0.65;
const MAX_ZOOM = 1.8;
/** Distance from the pointer to a value, in pixels, to show it. */
const HOVER_DISTANCE = 26;

/**
 * Mounts an interactive GPU-accelerated WebGL2 3D chart (with automatic Canvas 2D fallback)
 * into the given container element. Browser-only; call inside `afterNextRender`.
 *
 * It only draws when something changes, stops when it is not on screen, and does not move by
 * itself if the user prefers reduced motion. People turn it with a drag or the arrow keys, and
 * zoom with a pinch, the plus and minus keys, or the wheel after a click or with Ctrl.
 */
export function mountNeuralChart3D(
  container: HTMLElement,
  initialType: NeuralChart3DType,
  initialTheme: NeuralChart3DTheme,
  options?: NeuralChart3DMountOptions,
): NeuralChart3DController {
  let type: NeuralChart3DType = initialType;
  let theme: NeuralChart3DTheme = initialTheme;
  let palette: NeuralChart3DPalette = options?.palette ?? 'neural';
  let streaming = options?.streaming ?? true;
  let autoRotate = options?.autoRotate ?? true;
  let data = options?.data ?? null;
  const compact = options?.compact ?? false;
  const doc = container.ownerDocument;
  const win = doc.defaultView;

  const createCanvas = () => {
    const element = doc.createElement('canvas');
    element.style.cssText =
      'width:100%;height:100%;display:block;cursor:grab;touch-action:pan-y;outline-offset:-3px';
    if (!container.hasAttribute('tabindex')) element.tabIndex = 0;
    if (options?.label) {
      element.setAttribute('role', 'img');
      element.setAttribute('aria-label', options.label);
    }
    container.replaceChildren(element);
    return element;
  };
  let canvas = createCanvas();
  let gpu = createGpu(canvas);
  const usesGpu = gpu !== null;
  let ctx: CanvasRenderingContext2D | null = null;
  if (!usesGpu) {
    // A canvas that tried WebGL2 cannot change to 2D.
    canvas = createCanvas();
    ctx = canvas.getContext('2d');
  }

  let width = 600;
  let height = 400;
  let dpr = 1;
  let yaw = 0;
  let pitch = 0;
  let zoom = 1;
  let phase = 0;
  let rafId = 0;
  let lastFrame = 0;
  let disposed = false;
  let visible = true;
  let hovered = -1;
  /** Whether the person moved the camera. */
  let turned = false;
  let meshKey = '';
  let mesh: Float32Array = new Float32Array(0);
  let uploadedMesh: Float32Array | null = null;
  let dataVersion = 0;
  const pointers = new Map<number, { x: number; y: number }>();
  const motion = win?.matchMedia?.('(prefers-reduced-motion: reduce)');

  function resetCamera(): void {
    yaw = type === 'globe' ? yawOfPlaces() : -0.68;
    pitch = type === 'globe' ? 0.22 : 0.56;
    zoom = 1;
    turned = false;
  }

  /** Side of the globe where most of the places are. */
  function yawOfPlaces(): number {
    const points = (data?.places ?? []).map((p) => latLonToXyz(p.lat, p.lon, 1));
    let best = { yaw: -0.4, score: -Infinity };
    for (let i = 0; points.length > 0 && i < 72; i++) {
      const candidate = (i * Math.PI) / 36;
      const view = mat4OrbitView(candidate, 0.22, 0);
      const score = points.reduce((sum, point) => sum + transform(view, ...point)[2], 0);
      if (score > best.score) best = { yaw: candidate, score };
    }
    return best.yaw;
  }

  const matrix = (): Matrix | null =>
    type !== 'globe' && data?.values && data.values.some((row) => row.length > 0)
      ? data.values
      : null;
  const places = () => data?.places ?? GLOBE_NODES;
  const routes = () => (data?.places ? (data.routes ?? []) : GLOBE_ARCS);

  /** Whether the shape itself moves. Data does not, except the points along the routes. */
  const flows = () => streaming && (type === 'globe' ? routes().length > 0 : !matrix());
  const isMoving = () =>
    visible && !motion?.matches && pointers.size === 0 && hovered < 0 && (autoRotate || flows());

  function camera() {
    const aspect = width / Math.max(1, height);
    // On a narrow screen the camera goes back, so the sides are not cut.
    const fit = Math.max(1, 1.15 / aspect);
    const distance = ((type === 'globe' ? 4.6 : 5.8) * fit) / zoom;
    const view = mat4OrbitView(yaw, pitch, distance);
    // The floor is under the center, so the scene goes up a little.
    if (type !== 'globe') view[13] += 0.3;
    const mvp = mat4Multiply(mat4Perspective((42 * Math.PI) / 180, aspect, 0.1, 60), view);
    return { distance, view, mvp };
  }

  function currentMesh(): Float32Array {
    const values = matrix();
    const key = [type, palette, dataVersion, values || type === 'globe' ? '' : phase].join('|');
    if (key === meshKey) return mesh;
    meshKey = key;
    const stops = PALETTE_STOPS[palette];
    const detail = compact || !usesGpu ? 28 : 48;
    if (type === 'globe') {
      mesh = buildSphereGeometry(detail === 28 ? 22 : 34, detail === 28 ? 28 : 44, GLOBE_RADIUS, stops);
    } else if (type === 'bar') {
      mesh = values ? buildBarsGeometry(values, stops) : buildBarsGeometry(sampleBars(phase), stops, 1);
    } else if (values) {
      const { rows, cols } = readMatrix(values);
      mesh = buildSurfaceGeometry(divisions(cols, detail), divisions(rows, detail), dataHeight(values), stops);
    } else {
      mesh = buildSurfaceGeometry(detail, detail, (x, z) => surfaceY(x, z, phase), stops);
    }
    return mesh;
  }

  function render(): void {
    if (disposed || (usesGpu && !gpu)) return;
    const light = theme === 'light';
    const { distance, view, mvp } = camera();
    const gridRgba: [number, number, number, number] = light
      ? [0.1, 0.37, 0.82, 0.16]
      : [0.54, 0.71, 0.97, 0.18];
    const globe = type === 'globe';
    const { lines, points } = globe
      ? buildGlobeLinesAndPackets(GLOBE_RADIUS, phase, PALETTE_STOPS[palette], gridRgba, places(), routes())
      : {
          lines: buildFloorGridLines(type === 'bar' ? BAR_FLOOR : -0.78, FLOOR_SPAN, 8, gridRgba),
          points: new Float32Array(0),
        };
    const shape = currentMesh();
    const scene: Scene = {
      mvp,
      view,
      distance,
      mesh: shape,
      meshChanged: shape !== uploadedMesh,
      lines,
      points,
      pointSize: (compact ? 9 : 13) * dpr,
      light,
      globe,
    };
    if (gpu) {
      drawWithGpu(gpu, canvas, scene);
      uploadedMesh = shape;
    } else if (ctx) {
      drawWithCanvas(ctx, scene);
    }
  }

  function frame(now: number): void {
    rafId = 0;
    if (disposed) return;
    // The speed does not depend on the refresh rate of the screen.
    const seconds = lastFrame ? Math.min(0.1, (now - lastFrame) / 1000) : 0;
    if (isMoving()) {
      if (autoRotate) yaw += seconds * (type === 'globe' ? 0.33 : 0.2);
      if (flows()) phase += seconds * 1.56;
      lastFrame = now;
    } else {
      lastFrame = 0;
    }
    render();
    if (isMoving()) requestFrame();
  }

  function requestFrame(): void {
    if (!rafId && !disposed && visible && win) rafId = win.requestAnimationFrame(frame);
  }

  function resize(): void {
    const rect = container.getBoundingClientRect();
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    dpr = Math.min(2, win?.devicePixelRatio || 1);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    // A canvas is empty after it changes its size.
    render();
    requestFrame();
  }

  /** Positions of the values of the data. The sample shapes have none. */
  function anchors(): (readonly [number, number, number] | null)[] {
    if (type === 'globe') {
      return (data?.places ?? []).map((p) => latLonToXyz(p.lat, p.lon, GLOBE_RADIUS * 1.025));
    }
    const values = matrix();
    if (!values) return [];
    const { rows, cols, at } = readMatrix(values);
    const bars = layoutBars(values);
    const heightAt = dataHeight(values);
    const along = (i: number, count: number) =>
      count > 1 ? -FLOOR_SPAN + (2 * FLOOR_SPAN * i) / (count - 1) : 0;
    return Array.from({ length: rows * cols }, (_, i) => {
      const [r, c] = [Math.floor(i / cols), i % cols];
      const value = at(r, c);
      if (value === null) return null;
      if (type === 'bar') {
        return [bars.x(c), bars.zero + Math.max(0, value * bars.unit), bars.z(r)] as const;
      }
      const [x, z] = [along(c, cols), along(r, rows)];
      return [x, heightAt(x, z), z] as const;
    });
  }

  function hover(clientX: number, clientY: number): void {
    if (!options?.onHover || !data) return;
    const rect = canvas.getBoundingClientRect();
    const { view, mvp, distance } = camera();
    let best: { index: number; x: number; y: number; score: number } | null = null;
    anchors().forEach((anchor, index) => {
      if (!anchor) return;
      const p = transform(mvp, ...anchor);
      // The other side of the globe is not visible.
      if (type === 'globe' && transform(view, ...anchor)[2] < -distance + 0.25) return;
      const x = (p[0] / p[3] + 1) * 0.5 * rect.width;
      const y = (1 - p[1] / p[3]) * 0.5 * rect.height;
      const far = Math.hypot(x - (clientX - rect.left), y - (clientY - rect.top));
      const score = far + p[3] * 4;
      if (far <= HOVER_DISTANCE && (!best || score < best.score)) best = { index, x, y, score };
    });
    const next = best as { index: number; x: number; y: number } | null;
    setHover(next && { index: next.index, x: next.x, y: next.y });
  }

  function setHover(next: NeuralChart3DHover | null): void {
    const index = next?.index ?? -1;
    if (index === hovered) return;
    hovered = index;
    options?.onHover?.(next);
    requestFrame();
  }

  const zoomTo = (next: number): boolean => {
    const value = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next));
    if (value === zoom) return false;
    zoom = value;
    setHover(null);
    requestFrame();
    return true;
  };
  const turn = (dx: number, dy: number) => {
    turned = true;
    yaw += dx;
    pitch = Math.max(-1.2, Math.min(1.25, pitch + dy));
    setHover(null);
    requestFrame();
  };
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.style.cursor = 'grabbing';
    setHover(null);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // The pointer has already gone.
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    const last = pointers.get(e.pointerId);
    if (!last) {
      hover(e.clientX, e.clientY);
      return;
    }
    const before = pointers.size === 2 ? spread() : 0;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (before) zoomTo((zoom * spread()) / before);
    else turn((e.clientX - last.x) * 0.008, (e.clientY - last.y) * 0.008);
  };
  const onPointerEnd = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size === 0) canvas.style.cursor = 'grab';
    requestFrame();
  };
  const onPointerLeave = () => setHover(null);
  const onWheel = (e: WheelEvent) => {
    if (compact) return;
    // The wheel moves the page, unless the person asks for the zoom.
    if (!e.ctrlKey && !e.metaKey && !container.contains(doc.activeElement)) return;
    if (zoomTo(zoom - e.deltaY * 0.0008)) e.preventDefault();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') turn(-0.14, 0);
    else if (e.key === 'ArrowRight') turn(0.14, 0);
    else if (e.key === 'ArrowUp') turn(0, -0.12);
    else if (e.key === 'ArrowDown') turn(0, 0.12);
    else if (e.key === '+' || e.key === '=') zoomTo(zoom + 0.12);
    else if (e.key === '-') zoomTo(zoom - 0.12);
    else if (e.key === '0') controller.resetCamera();
    else return;
    e.preventDefault();
  };
  const onContextLost = (e: Event) => {
    e.preventDefault();
    gpu = null;
  };
  const onContextRestored = () => {
    gpu = createGpu(canvas);
    uploadedMesh = null;
    requestFrame();
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerEnd);
  canvas.addEventListener('pointercancel', onPointerEnd);
  canvas.addEventListener('pointerleave', onPointerLeave);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  container.addEventListener('keydown', onKeyDown);
  motion?.addEventListener('change', requestFrame);

  const intersection =
    win && 'IntersectionObserver' in win
      ? new win.IntersectionObserver((entries) => {
          visible = entries[entries.length - 1].isIntersecting;
          lastFrame = 0;
          requestFrame();
        })
      : null;
  intersection?.observe(container);

  const controller: NeuralChart3DController = {
    backend: usesGpu ? 'webgl2' : 'canvas2d',
    setType(next) {
      if (next === type) return;
      type = next;
      setHover(null);
      controller.resetCamera();
    },
    setTheme(next) {
      theme = next;
      requestFrame();
    },
    setPalette(next) {
      palette = next;
      requestFrame();
    },
    setStreaming(next) {
      streaming = next;
      requestFrame();
    },
    setAutoRotate(next) {
      autoRotate = next;
      requestFrame();
    },
    setData(next) {
      if (next === data) return;
      data = next;
      dataVersion++;
      if (type === 'globe' && !turned && zoom === 1) resetCamera();
      setHover(null);
      requestFrame();
    },
    resetCamera() {
      resetCamera();
      setHover(null);
      requestFrame();
    },
    getCanvas() {
      return canvas;
    },
    resize,
    dispose() {
      if (disposed) return;
      disposed = true;
      win?.cancelAnimationFrame(rafId);
      intersection?.disconnect();
      motion?.removeEventListener('change', requestFrame);
      container.removeEventListener('keydown', onKeyDown);
      // The canvas goes away with its other listeners.
      canvas.removeEventListener('webglcontextlost', onContextLost);
      gpu?.gl.getExtension('WEBGL_lose_context')?.loseContext();
      gpu = null;
      canvas.remove();
    },
  };

  resetCamera();
  resize();
  return controller;
}
