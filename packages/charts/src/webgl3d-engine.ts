/** Supported 3D chart scene types rendered by `<n-chart-3d>` and the WebGL2 engine. */
export type NeuralChart3DType = 'surface' | 'bar' | 'globe';

/** Supported color palettes for 3D charts. */
export type NeuralChart3DPalette = 'neural' | 'emerald' | 'sunset' | 'mono';

/** Resolved color scheme for 3D rendering. */
export type NeuralChart3DTheme = 'dark' | 'light';

/** Active rendering backend selected at runtime. */
export type NeuralChart3DBackend = 'webgl2' | 'canvas2d';

/** Options accepted when mounting a 3D chart canvas. */
export interface NeuralChart3DMountOptions {
  readonly compact?: boolean;
  readonly autoRotate?: boolean;
  readonly streaming?: boolean;
  readonly palette?: NeuralChart3DPalette;
}

/** Imperative controller returned by `mountNeuralChart3D`. */
export interface NeuralChart3DController {
  readonly backend: NeuralChart3DBackend;
  setType(type: NeuralChart3DType): void;
  setTheme(theme: NeuralChart3DTheme): void;
  setPalette(palette: NeuralChart3DPalette): void;
  setStreaming(streaming: boolean): void;
  setAutoRotate(autoRotate: boolean): void;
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

function buildSurfaceGeometry(
  N: number,
  phase: number,
  stops: readonly [number, number, number][],
): Float32Array {
  const span = 1.65;
  const step = (2 * span) / N;
  const eps = 0.04;
  const verts = new Float32Array(N * N * 6 * 9);
  let ptr = 0;

  const samplePoint = (i: number, j: number) => {
    const x = -span + i * step;
    const z = -span + j * step;
    const y = surfaceY(x, z, phase);
    const dx = (surfaceY(x + eps, z, phase) - surfaceY(x - eps, z, phase)) / (2 * eps);
    const dz = (surfaceY(x, z + eps, phase) - surfaceY(x, z - eps, phase)) / (2 * eps);
    const len = Math.hypot(-dx, 1, -dz) || 1;
    const [r, g, b] = sampleRgb01((y + 0.85) / 1.85, stops);
    return [x, y, z, -dx / len, 1 / len, -dz / len, r, g, b] as const;
  };

  const grid: (readonly [number, number, number, number, number, number, number, number, number])[][] = [];
  for (let i = 0; i <= N; i++) {
    const row = [];
    for (let j = 0; j <= N; j++) row.push(samplePoint(i, j));
    grid.push(row);
  }

  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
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

function buildBarsGeometry(
  phase: number,
  stops: readonly [number, number, number][],
): Float32Array {
  const rows = 7;
  const cols = 7;
  const step = 0.42;
  const half = step * 0.34;
  const floorY = -0.68;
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
      const x = (cIdx - (cols - 1) / 2) * step;
      const z = (r - (rows - 1) / 2) * step;
      const baseVal = 0.25 + 0.62 * Math.abs(Math.sin(r * 0.65 + cIdx * 0.45 + phase * 0.65));
      const spike = r === 3 && cIdx === 4 ? 0.48 : 0;
      const h = Math.min(1.55, baseVal + spike);
      const y0 = floorY;
      const y1 = floorY + h;
      const col = sampleRgb01(h / 1.55, stops);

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
  return verts;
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
  for (let idx = 0; idx < GLOBE_ARCS.length; idx++) {
    const [iA, iB] = GLOBE_ARCS[idx];
    const a = latLonToXyz(GLOBE_NODES[iA].lat, GLOBE_NODES[iA].lon, radius * 1.01);
    const b = latLonToXyz(GLOBE_NODES[iB].lat, GLOBE_NODES[iB].lon, radius * 1.01);
    const mx = (a[0] + b[0]) * 0.5;
    const my = (a[1] + b[1]) * 0.5;
    const mz = (a[2] + b[2]) * 0.5;
    const mLen = Math.hypot(mx, my, mz) || 1;
    const lift = radius * 1.38;
    const cx = (mx / mLen) * lift;
    const cy = (my / mLen) * lift;
    const cz = (mz / mLen) * lift;

    const [cr, cg, cb] = sampleRgb01(idx / GLOBE_ARCS.length, stops);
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
  for (let i = 0; i < GLOBE_NODES.length; i++) {
    const pos = latLonToXyz(GLOBE_NODES[i].lat, GLOBE_NODES[i].lon, radius * 1.025);
    const [r, g, b] = sampleRgb01(i / GLOBE_NODES.length, stops);
    pointData.push(...pos, r, g, b, 1.0);
  }

  return { lines: new Float32Array(lineData), points: new Float32Array(pointData) };
}

/**
 * Mounts an interactive GPU-accelerated WebGL2 3D chart (with automatic Canvas 2D fallback)
 * into the given container element. Browser-only; call inside `afterNextRender`.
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
  const compact = options?.compact ?? false;

  const canvas = container.ownerDocument.createElement('canvas');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  canvas.style.cursor = 'grab';
  container.innerHTML = '';
  container.appendChild(canvas);

  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
  });

  const litProg = gl ? createProgram(gl, LIT_VS, LIT_FS) : null;
  const lineProg = gl ? createProgram(gl, LINE_VS, LINE_FS) : null;
  const useWebGL2 = Boolean(gl && litProg && lineProg);

  const litBuf = gl && useWebGL2 ? gl.createBuffer() : null;
  const lineBuf = gl && useWebGL2 ? gl.createBuffer() : null;
  const litVao = gl && useWebGL2 ? gl.createVertexArray() : null;
  const lineVao = gl && useWebGL2 ? gl.createVertexArray() : null;

  if (gl && useWebGL2 && litVao && litBuf && lineVao && lineBuf) {
    gl.bindVertexArray(litVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, litBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24);

    gl.bindVertexArray(lineVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
    gl.bindVertexArray(null);
  }

  let width = 600;
  let height = 400;
  let dpr = Math.min(2, container.ownerDocument.defaultView?.devicePixelRatio || 1);
  let yaw = initialType === 'globe' ? -0.4 : -0.68;
  let pitch = initialType === 'globe' ? 0.22 : 0.56;
  let zoom = 1;
  let phase = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let rafId = 0;
  let disposed = false;

  function resize(): void {
    const rect = container.getBoundingClientRect();
    width = Math.max(200, Math.floor(rect.width));
    height = Math.max(160, Math.floor(rect.height));
    dpr = Math.min(2, container.ownerDocument.defaultView?.devicePixelRatio || 1);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
  }

  function renderWebGL2(): void {
    if (!gl || !litProg || !lineProg || !litVao || !litBuf || !lineVao || !lineBuf) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (theme === 'light') {
      gl.clearColor(0.968, 0.973, 0.992, 1);
    } else {
      gl.clearColor(0.039, 0.043, 0.086, 1);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const aspect = canvas.width / Math.max(1, canvas.height);
    const proj = mat4Perspective((42 * Math.PI) / 180, aspect, 0.1, 40);
    const dist = (type === 'globe' ? 4.3 : 4.9) / zoom;
    const view = mat4OrbitView(yaw, pitch, dist);
    const mvp = mat4Multiply(proj, view);
    const stops = PALETTE_STOPS[palette];
    const gridRgba: [number, number, number, number] =
      theme === 'light' ? [0.1, 0.37, 0.82, 0.16] : [0.54, 0.71, 0.97, 0.18];

    // 1. Lit 3D mesh (Surface, Bars, or Globe sphere)
    const meshData =
      type === 'surface'
        ? buildSurfaceGeometry(compact ? 30 : 48, phase, stops)
        : type === 'bar'
          ? buildBarsGeometry(phase, stops)
          : buildSphereGeometry(compact ? 22 : 34, compact ? 28 : 44, 1.38, stops);

    gl.useProgram(litProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(litProg, 'uMvp'), false, mvp);
    gl.uniformMatrix4fv(gl.getUniformLocation(litProg, 'uView'), false, view);
    gl.uniform1f(gl.getUniformLocation(litProg, 'uAmbient'), theme === 'light' ? 0.42 : 0.28);
    gl.uniform1f(gl.getUniformLocation(litProg, 'uFresnel'), type === 'globe' ? 0.95 : 0.28);

    gl.bindVertexArray(litVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, litBuf);
    gl.bufferData(gl.ARRAY_BUFFER, meshData, gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.TRIANGLES, 0, meshData.length / 9);

    // 2. Lines / Floor Grid / Globe Arcs & GPU Points
    gl.useProgram(lineProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(lineProg, 'uMvp'), false, mvp);
    gl.bindVertexArray(lineVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);

    if (type === 'globe') {
      const { lines, points } = buildGlobeLinesAndPackets(1.38, phase, stops, gridRgba);
      gl.uniform1i(gl.getUniformLocation(lineProg, 'uRoundPoint'), 0);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uPointSize'), 1);
      gl.bufferData(gl.ARRAY_BUFFER, lines, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.LINES, 0, lines.length / 7);

      gl.uniform1i(gl.getUniformLocation(lineProg, 'uRoundPoint'), 1);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uPointSize'), (compact ? 9 : 13) * dpr);
      gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.POINTS, 0, points.length / 7);
    } else {
      const floorLines = buildFloorGridLines(type === 'bar' ? -0.68 : -0.78, 1.65, 8, gridRgba);
      gl.uniform1i(gl.getUniformLocation(lineProg, 'uRoundPoint'), 0);
      gl.uniform1f(gl.getUniformLocation(lineProg, 'uPointSize'), 1);
      gl.bufferData(gl.ARRAY_BUFFER, floorLines, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.LINES, 0, floorLines.length / 7);
    }
    gl.bindVertexArray(null);
  }

  function renderFallback2D(): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = theme === 'light' ? '#f7f8fd' : '#0a0b16';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = theme === 'light' ? '#1a5fd0' : '#8ab4f8';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(`Neural 3D (${type}) — Canvas fallback`, 18, 28);
  }

  const win = container.ownerDocument.defaultView;
  function frame(): void {
    if (disposed) return;
    if (autoRotate && !dragging) {
      yaw += type === 'globe' ? 0.0055 : 0.0034;
    }
    if (streaming) {
      phase += 0.026;
    }
    if (useWebGL2) {
      renderWebGL2();
    } else {
      renderFallback2D();
    }
    if (win) {
      rafId = win.requestAnimationFrame(frame);
    }
  }

  const onPointerDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.style.cursor = 'grabbing';
    canvas.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    yaw += dx * 0.008;
    pitch = Math.max(-1.2, Math.min(1.25, pitch + dy * 0.008));
  };
  const onPointerUp = (e: PointerEvent) => {
    dragging = false;
    canvas.style.cursor = 'grab';
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };
  const onWheel = (e: WheelEvent) => {
    if (compact) return;
    e.preventDefault();
    zoom = Math.max(0.65, Math.min(1.8, zoom - e.deltaY * 0.0008));
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  resize();
  if (win) {
    rafId = win.requestAnimationFrame(frame);
  }

  return {
    backend: useWebGL2 ? 'webgl2' : 'canvas2d',
    setType(next) {
      if (next === type) return;
      type = next;
      yaw = next === 'globe' ? -0.4 : -0.68;
      pitch = next === 'globe' ? 0.22 : 0.56;
      zoom = 1;
    },
    setTheme(next) {
      theme = next;
    },
    setPalette(next) {
      palette = next;
    },
    setStreaming(next) {
      streaming = next;
    },
    setAutoRotate(next) {
      autoRotate = next;
    },
    resetCamera() {
      yaw = type === 'globe' ? -0.4 : -0.68;
      pitch = type === 'globe' ? 0.22 : 0.56;
      zoom = 1;
    },
    getCanvas() {
      return canvas;
    },
    resize,
    dispose() {
      disposed = true;
      win?.cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      if (gl && useWebGL2) {
        if (litBuf) gl.deleteBuffer(litBuf);
        if (lineBuf) gl.deleteBuffer(lineBuf);
        if (litVao) gl.deleteVertexArray(litVao);
        if (lineVao) gl.deleteVertexArray(lineVao);
        if (litProg) gl.deleteProgram(litProg);
        if (lineProg) gl.deleteProgram(lineProg);
      }
      canvas.remove();
    },
  };
}
