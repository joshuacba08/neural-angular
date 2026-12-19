import { shapePreview } from './playground-shapes';

export const FLOW_SANDBOX_CSS = `
  body:has(n-flow-sandbox) {
    padding: 0;
    display: block;
    overflow: hidden;
  }
  n-flow-sandbox {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100vh;
    background: var(--n-bg-canvas, #070812);
    color: var(--n-text-1, #f1f5f9);
    font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
    user-select: none;
  }
  .nfs-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
    padding: 8px 12px;
    border-bottom: 1px solid var(--n-border-2, rgba(255,255,255,0.1));
    background: var(--n-surface-1, #0d1021);
    z-index: 20;
  }
  .nfs-bar-left, .nfs-bar-right {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .nfs-title {
    font-size: 12px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--n-text-1, #f8fafc);
  }
  .nfs-badge {
    font-size: 10px;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 999px;
    background: rgba(66,133,244,0.18);
    color: #93c5fd;
    border: 1px solid rgba(66,133,244,0.38);
    font-family: 'JetBrains Mono', monospace;
  }
  .nfs-btn {
    padding: 4px 9px;
    border-radius: 7px;
    border: 1px solid var(--n-border-2, rgba(255,255,255,0.14));
    background: var(--n-surface-2, rgba(255,255,255,0.04));
    color: var(--n-text-1, #e2e8f0);
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: border-color 120ms ease, background 120ms ease;
  }
  .nfs-btn:hover { border-color: #669df6; }
  .nfs-btn.is-active {
    background: rgba(66,133,244,0.22);
    border-color: #669df6;
    color: #dbeafe;
  }
  .nfs-btn.is-primary {
    background: linear-gradient(135deg, #4285f4, #7b5cf6);
    border-color: transparent;
    color: #fff;
  }
  .nfs-stage {
    position: relative;
    flex: 1;
    overflow: hidden;
    touch-action: none;
    cursor: grab;
    background-color: var(--n-bg-canvas, #070812);
    background-image: radial-gradient(rgba(148,163,184,0.22) 1px, transparent 1px);
    background-size: 20px 20px;
  }
  .nfs-stage.is-lines {
    background-image:
      linear-gradient(to right, rgba(148,163,184,0.08) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(148,163,184,0.08) 1px, transparent 1px);
    background-size: 24px 24px;
  }
  .nfs-stage.is-panning { cursor: grabbing; }
  .nfs-canvas-edges {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .nfs-viewport {
    position: absolute;
    top: 0;
    left: 0;
    transform-origin: 0 0;
    will-change: transform;
  }
  .nfs-svg {
    position: absolute;
    top: 0;
    left: 0;
    overflow: visible;
    pointer-events: none;
  }
  .nfs-edge-path {
    fill: none;
    stroke-linecap: round;
    transition: stroke 140ms ease;
  }
  .nfs-edge-dash {
    stroke-dasharray: 6 5;
    animation: nfs-dash 0.7s linear infinite;
  }
  @keyframes nfs-dash { to { stroke-dashoffset: -22; } }
  .nfs-node {
    position: absolute;
    width: 184px;
    border-radius: 12px;
    border: 1px solid var(--n-border-2, rgba(255,255,255,0.14));
    background: var(--n-surface-1, #121528);
    box-shadow: 0 10px 26px rgba(0,0,0,0.36);
    padding: 10px 12px;
    cursor: grab;
    transition: box-shadow 140ms ease, border-color 140ms ease;
  }
  .nfs-node:active { cursor: grabbing; }
  .nfs-node.is-selected {
    border-color: #669df6;
    box-shadow: 0 0 0 2px rgba(102,157,246,0.32), 0 12px 28px rgba(0,0,0,0.42);
  }
  .nfs-node[data-status="running"] {
    border-color: #38bdf8;
    box-shadow: 0 0 0 2px rgba(56,189,248,0.6), 0 0 22px rgba(56,189,248,0.28);
  }
  .nfs-node[data-status="success"] {
    border-color: rgba(52,211,153,0.65);
    box-shadow: 0 0 0 1.5px rgba(52,211,153,0.4);
  }
  .nfs-node[data-pinned="true"] {
    border-color: rgba(251,191,36,0.7);
    box-shadow: 0 0 0 1.5px rgba(251,191,36,0.5);
  }
  .nfs-pin-badge {
    position: absolute;
    top: -11px;
    left: 6px;
    padding: 1px 6px;
    border-radius: 999px;
    font-size: 9px;
    font-weight: 700;
    background: rgba(245,158,11,0.22);
    border: 1px solid rgba(251,191,36,0.65);
    color: #fde68a;
  }
  .nfs-subflow {
    position: absolute;
    width: 210px;
    border-radius: 13px;
    border: 1.5px solid rgba(123,92,246,0.68);
    background: linear-gradient(180deg, rgba(123,92,246,0.18), var(--n-surface-1, #121528) 46%);
    box-shadow: 0 12px 28px rgba(0,0,0,0.4);
    padding: 10px 12px;
    cursor: grab;
  }
  .nfs-subflow-ports {
    display: flex;
    justify-content: space-between;
    margin-top: 8px;
    font-size: 10px;
    font-family: 'JetBrains Mono', monospace;
    color: #c4b5fd;
  }
  .nfs-node[data-diff="added"] {
    border-color: #34d399;
    box-shadow: 0 0 0 2px rgba(52,211,153,0.55);
  }
  .nfs-node[data-diff="modified"] {
    border-color: #fbbf24;
    box-shadow: 0 0 0 2px rgba(251,191,36,0.55);
  }
  .nfs-node[data-diff="removed"] {
    border-color: #f87171;
    border-style: dashed;
    opacity: 0.62;
  }
  .nfs-node-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin-bottom: 4px;
  }
  .nfs-node-title {
    font-size: 12px;
    font-weight: 700;
    color: var(--n-text-1, #f8fafc);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .nfs-node-tag {
    font-size: 9.5px;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 999px;
    background: rgba(123,92,246,0.2);
    color: #c4b5fd;
    font-family: 'JetBrains Mono', monospace;
  }
  .nfs-node-sub {
    font-size: 10.5px;
    color: var(--n-text-2, #94a3b8);
    line-height: 1.35;
  }
  .nfs-port {
    position: absolute;
    top: 50%;
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: #1e293b;
    border: 2px solid #669df6;
    cursor: crosshair;
    transition: transform 110ms ease, background 110ms ease;
    z-index: 4;
  }
  .nfs-port--in {
    left: 0;
    transform: translate(-50%, -50%);
  }
  .nfs-port--out {
    right: 0;
    transform: translate(50%, -50%);
  }
  .nfs-port--in:hover, .nfs-port--in.is-snap {
    transform: translate(-50%, -50%) scale(1.35);
    background: #38bdf8;
    box-shadow: 0 0 0 5px rgba(56,189,248,0.28);
  }
  .nfs-port--out:hover, .nfs-port--out.is-snap {
    transform: translate(50%, -50%) scale(1.35);
    background: #38bdf8;
    box-shadow: 0 0 0 5px rgba(56,189,248,0.28);
  }
  .nfs-group {
    position: absolute;
    border-radius: 14px;
    border: 1.5px dashed rgba(123,92,246,0.6);
    background: rgba(123,92,246,0.07);
    backdrop-filter: blur(4px);
    padding: 10px 12px;
    cursor: grab;
  }
  .nfs-group.is-collapsed {
    border-style: solid;
    background: var(--n-surface-1, #13162b);
    box-shadow: 0 10px 26px rgba(0,0,0,0.4);
  }
  .nfs-group-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .nfs-group-btn {
    padding: 2px 7px;
    border-radius: 6px;
    border: 1px solid rgba(167,139,250,0.45);
    background: rgba(123,92,246,0.2);
    color: #ddd6fe;
    font-size: 10px;
    font-weight: 700;
    cursor: pointer;
  }
  .nfs-telemetry-pill {
    position: absolute;
    top: -12px;
    right: 6px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 7px;
    border-radius: 999px;
    border: 1px solid rgba(148,163,184,0.3);
    background: #0d1021;
    color: #e2e8f0;
    font-size: 9.5px;
    font-family: 'JetBrains Mono', monospace;
    cursor: pointer;
    z-index: 6;
  }
  .nfs-telemetry-pill:hover { border-color: #38bdf8; }
  .nfs-dot { width: 6px; height: 6px; border-radius: 50%; background: #94a3b8; }
  .nfs-dot[data-s="running"] { background: #38bdf8; box-shadow: 0 0 6px #38bdf8; }
  .nfs-dot[data-s="success"] { background: #34d399; }
  .nfs-diff-badge {
    position: absolute;
    top: -12px;
    left: 6px;
    padding: 2px 7px;
    border-radius: 999px;
    font-size: 9.5px;
    font-weight: 700;
    text-transform: uppercase;
    z-index: 6;
  }
  .nfs-diff-badge.added { background: rgba(16,185,129,0.22); color: #6ee7b7; border: 1px solid rgba(52,211,153,0.6); }
  .nfs-diff-badge.modified { background: rgba(245,158,11,0.22); color: #fde68a; border: 1px solid rgba(251,191,36,0.6); }
  .nfs-diff-badge.removed { background: rgba(239,68,68,0.22); color: #fca5a5; border: 1px solid rgba(248,113,113,0.6); }
  .nfs-edge-chip {
    position: absolute;
    transform: translate(-50%, -50%);
    padding: 2px 7px;
    border-radius: 999px;
    border: 1px solid rgba(56,189,248,0.45);
    background: #0d1021;
    color: #e2e8f0;
    font-size: 10px;
    font-family: 'JetBrains Mono', monospace;
    cursor: pointer;
    z-index: 8;
    white-space: nowrap;
  }
  .nfs-edge-chip:hover { border-color: #38bdf8; box-shadow: 0 0 0 2px rgba(56,189,248,0.25); }
  .nfs-hud {
    position: absolute;
    top: 10px;
    left: 10px;
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    padding: 6px 10px;
    border-radius: 10px;
    border: 1px solid rgba(255,255,255,0.12);
    background: rgba(11,14,28,0.9);
    backdrop-filter: blur(10px);
    font-size: 11px;
    font-family: 'JetBrains Mono', monospace;
    color: #cbd5e1;
    z-index: 15;
  }
  .nfs-controls {
    position: absolute;
    bottom: 12px;
    left: 12px;
    display: flex;
    gap: 4px;
    padding: 4px;
    border-radius: 10px;
    border: 1px solid rgba(255,255,255,0.12);
    background: rgba(11,14,28,0.9);
    z-index: 15;
  }
  .nfs-inspector {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 260px;
    max-height: 290px;
    overflow: auto;
    padding: 10px 12px;
    border-radius: 12px;
    border: 1px solid rgba(56,189,248,0.4);
    background: rgba(10,13,26,0.96);
    backdrop-filter: blur(12px);
    box-shadow: 0 14px 34px rgba(0,0,0,0.48);
    z-index: 18;
    font-size: 11px;
  }
  .nfs-inspector pre {
    margin: 6px 0 0;
    padding: 7px;
    border-radius: 8px;
    background: rgba(3,6,14,0.8);
    color: #bae6fd;
    font-family: 'JetBrains Mono', monospace;
    font-size: 10px;
    overflow-x: auto;
  }
  .nfs-replay {
    position: absolute;
    bottom: 12px;
    left: 50%;
    transform: translateX(-50%);
    width: min(470px, calc(100% - 140px));
    padding: 8px 12px;
    border-radius: 12px;
    border: 1px solid rgba(255,255,255,0.14);
    background: rgba(10,13,26,0.94);
    backdrop-filter: blur(12px);
    box-shadow: 0 12px 30px rgba(0,0,0,0.45);
    z-index: 16;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .nfs-replay-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11px;
  }
  .nfs-replay input[type="range"] {
    width: 100%;
    accent-color: #38bdf8;
    cursor: pointer;
  }
  .nfs-lod-simp {
    position: absolute;
    width: 160px;
    height: 44px;
    border-radius: 8px;
    border: 1px solid rgba(102,157,246,0.38);
    background: #141931;
    display: flex;
    align-items: center;
    padding: 0 10px;
    font-size: 11px;
    font-weight: 600;
    color: #cbd5e1;
  }
  .nfs-lod-min {
    position: absolute;
    width: 160px;
    height: 44px;
    border-radius: 6px;
    background: rgba(102,157,246,0.34);
    border: 1px solid rgba(102,157,246,0.6);
  }
  .nfs-peer-cursor {
    position: absolute;
    top: 0;
    left: 0;
    display: inline-flex;
    align-items: flex-start;
    gap: 3px;
    pointer-events: none;
    transition: transform 280ms linear;
    z-index: 22;
  }
  .nfs-peer-tag {
    margin-top: 10px;
    padding: 2px 7px;
    border-radius: 999px;
    font-size: 9.5px;
    font-weight: 700;
    color: #070812;
    white-space: nowrap;
  }
  .nfs-quick-menu {
    position: absolute;
    top: 52px;
    left: 50%;
    transform: translateX(-50%);
    width: 240px;
    padding: 8px;
    border-radius: 12px;
    border: 1px solid rgba(102,157,246,0.45);
    background: rgba(10,13,26,0.96);
    backdrop-filter: blur(12px);
    box-shadow: 0 16px 36px rgba(0,0,0,0.48);
    z-index: 25;
    display: grid;
    gap: 4px;
  }
  .nfs-quick-menu button {
    text-align: left;
    padding: 6px 9px;
    border-radius: 7px;
    border: 1px solid transparent;
    background: rgba(255,255,255,0.03);
    color: var(--n-text-1, #f1f5f9);
    font-size: 11px;
    cursor: pointer;
  }
  .nfs-quick-menu button:hover {
    border-color: #669df6;
    background: rgba(66,133,244,0.16);
  }
  [data-n-theme="light"] .nfs-hud,
  [data-n-theme="light"] .nfs-controls,
  [data-n-theme="light"] .nfs-inspector,
  [data-n-theme="light"] .nfs-replay,
  [data-n-theme="light"] .nfs-telemetry-pill,
  [data-n-theme="light"] .nfs-edge-chip {
    background: rgba(255,255,255,0.95);
    color: #0f172a;
    border-color: rgba(15,23,42,0.16);
    box-shadow: 0 8px 22px rgba(15,23,42,0.12);
  }
  [data-n-theme="light"] .nfs-inspector pre {
    background: #f1f5f9;
    color: #0f172a;
  }
  [data-n-theme="light"] .nfs-lod-simp {
    background: #ffffff;
    color: #0f172a;
  }
  [data-n-theme="light"] .nfs-port {
    background: #ffffff;
  }
  [data-n-theme="light"] .nfs-btn.is-active {
    background: rgba(66,133,244,0.14);
    color: #1d4ed8;
  }
`;

export const FLOW_SANDBOX_SCRIPT = `
(function initFlowSandboxes() {
  document.querySelectorAll('n-flow-sandbox').forEach((host) => {
    const mode = host.getAttribute('mode') || 'agent-router';
    if (mode === 'shapes') {
      ${shapePreview}
      return;
    }
    let edgeType = host.getAttribute('edge-type') || 'smart';
    let animation = host.getAttribute('animation') || 'both';
    const grid = host.getAttribute('grid') || 'dots';
    const title = host.getAttribute('title') || 'Neural Flow Live Canvas';
    let stressCount = Number(host.getAttribute('node-count') || '5000');
    let cullingOn = host.getAttribute('culling') !== 'false';
    let lodOn = host.getAttribute('lod') !== 'false';
    let canvasEdgesOn = host.getAttribute('canvas-edges') === 'true' || mode === 'stress';

    let vp = { x: 24, y: 36, zoom: mode === 'stress' ? 0.68 : 0.86 };
    let nodes = [];
    let edges = [];
    let groupCollapsed = false;
    let diffActive = false;
    let traceStep = -1;
    let playTimer = null;
    let inspected = null;
    let wireDraft = null;
    let layoutDir = 'LR';
    let peersOn = mode === 'collab-export';
    let peerTick = 0;
    let peerTimer = null;
    let quickOpen = false;
    let exportView = null;
    let historyStack = [];
    let extractedDef = null;
    let reuseCount = 1;
    let inlineCounter = 1;
    let crmSeen = new Map();
    let crmCreated = 0;
    let crmDupBlocked = 0;
    let crmLastMsg = 'Click "Send #8841" twice to verify single CRM record';
    let crmPreviewOpen = false;
    let crmNodeStatus = '';
    let codePinned = false;
    let codeTestsPassed = null;
    let codeFlowLabel = 'Flow A · Checkout';
    let codeReportOpen = false;
    let codeLastMsg = 'Run 3 sample order fixtures, pin v1.0.0, then reuse in Flow B';

    const traceScript = [
      { label: 'Pipeline triggered by prompt', node: {}, edge: {} },
      { label: 'User Prompt → success (14ms · 28t)', node: { prompt: { status: 'success', ms: 14, tok: 28, out: { prompt: 'Summarize Q4 p95 regressions' } } }, edge: {} },
      { label: 'Edge prompt → Intent Router', node: { prompt: { status: 'success', ms: 14, tok: 28, out: { prompt: 'Summarize Q4 p95 regressions' } } }, edge: { e1: { active: true, label: 'prompt (28t)', ms: 6, payload: { prompt: 'Summarize Q4 p95 regressions', locale: 'es-ES' } } } },
      { label: 'Intent Router → success (52ms · 146t)', node: { prompt: { status: 'success', ms: 14, tok: 28 }, router: { status: 'success', ms: 52, tok: 146, out: { branches: ['rag', 'tool'], confidence: 0.96 } } }, edge: { e1: { active: false, label: 'prompt (28t)', ms: 6, payload: { prompt: 'Summarize Q4 p95 regressions' } } } },
      { label: 'Semantic + Action payloads dispatched', node: { prompt: { status: 'success', ms: 14, tok: 28 }, router: { status: 'success', ms: 52, tok: 146 } }, edge: { e1: { active: false, label: 'prompt (28t)', payload: { prompt: 'Summarize Q4 p95 regressions' } }, e2: { active: true, label: 'topK: 8 chunks', ms: 11, payload: { query: 'Q4 latency p95', topK: 8 } }, e3: { active: true, label: 'metrics.query()', ms: 9, payload: { fn: 'metrics.query', window: '90d' } } } },
      { label: 'RAG (118ms) & Tool (215ms) succeeded', node: { prompt: { status: 'success', ms: 14, tok: 28 }, router: { status: 'success', ms: 52, tok: 146 }, rag: { status: 'success', ms: 118, tok: 890, out: { matches: 8, topScore: 0.93 } }, tool: { status: 'success', ms: 215, tok: 312, out: { p95Delta: '+39.4%', deltaMs: 56 } } }, edge: { e1: { active: false, label: 'prompt' }, e2: { active: false, label: 'topK: 8', payload: { topK: 8 } }, e3: { active: false, label: 'metrics()', payload: { fn: 'metrics.query' } } } },
      { label: 'Context & metrics → Synthesizer', node: { prompt: { status: 'success', ms: 14, tok: 28 }, router: { status: 'success', ms: 52, tok: 146 }, rag: { status: 'success', ms: 118, tok: 890 }, tool: { status: 'success', ms: 215, tok: 312 } }, edge: { e1: { active: false, label: 'prompt' }, e2: { active: false, label: 'topK: 8', payload: { topK: 8 } }, e3: { active: false, label: 'metrics()', payload: { fn: 'metrics.query' } }, e4: { active: true, label: '8 chunks (890t)', ms: 14, payload: { chunks: 8, citations: ['postmortem-q4.md'] } }, e5: { active: true, label: 'p95: +39.4%', ms: 8, payload: { p95Delta: '+39.4%', deltaMs: 56 } } } },
      { label: 'Response Synthesizer → verified (320ms · 1,420t)', node: { prompt: { status: 'success', ms: 14, tok: 28 }, router: { status: 'success', ms: 52, tok: 146 }, rag: { status: 'success', ms: 118, tok: 890 }, tool: { status: 'success', ms: 215, tok: 312 }, synth: { status: 'success', ms: 320, tok: 1420, out: { summary: 'Q4 p95 rose +39.4% due to cold edge cache.', grounded: true } } }, edge: { e1: { active: false, label: 'prompt' }, e2: { active: false, label: 'topK: 8', payload: { topK: 8 } }, e3: { active: false, label: 'metrics()', payload: { fn: 'metrics.query' } }, e4: { active: false, label: '8 chunks', payload: { chunks: 8 } }, e5: { active: false, label: 'p95 +39.4%', payload: { p95Delta: '+39.4%' } } } }
    ];

    function buildInitialData() {
      if (mode === 'stress') {
        nodes = [];
        edges = [];
        const cols = Math.ceil(Math.sqrt(stressCount));
        for (let i = 0; i < stressCount; i++) {
          const r = Math.floor(i / cols);
          const c = i % cols;
          nodes.push({ id: 'n-' + i, x: c * 220, y: r * 92, w: 160, h: 44, title: 'Node #' + (i + 1), badge: i % 3 === 0 ? 'Agent' : 'Step', sub: 'Quadtree indexed' });
          if (c > 0) edges.push({ id: 'e-' + i, source: 'n-' + (i - 1), target: 'n-' + i, color: 'rgba(102,157,246,0.42)' });
        }
        return;
      }
      if (mode === 'code-node') {
        nodes = [
          { id: 'order-in', x: 20, y: 118, w: 184, h: 74, title: 'Checkout Order', badge: 'EVENT', sub: 'subtotal, tier, taxRate' },
          { id: 'calc-price', x: 266, y: 102, w: 230, h: 98, title: 'Price Calculator', badge: 'TS · v1.0.0', sub: 'pricing-engine · 50ms · 32MB · net:off' },
          { id: 'inv-out', x: 560, y: 118, w: 180, h: 74, title: 'Invoice Output', badge: 'Output', sub: 'discount, tax, total' }
        ];
        edges = [
          { id: 'e-p1', source: 'order-in', target: 'calc-price', label: 'order', color: '#818cf8' },
          { id: 'e-p2', source: 'calc-price', target: 'inv-out', label: 'total', color: '#34d399' }
        ];
        vp = { x: 20, y: 36, zoom: 0.78 };
        return;
      }
      if (mode === 'crm-dedup') {
        nodes = [
          { id: 'webhook-order', x: 24, y: 118, w: 204, h: 76, title: 'Order Webhook', badge: 'WEBHOOK', sub: 'POST /hooks/orders · dedup: order.id' },
          { id: 'mapper', x: 284, y: 118, w: 196, h: 76, title: 'Field Mapper', badge: '5 fields', sub: 'order.id → externalId, email → trim' },
          { id: 'crm-upsert', x: 536, y: 118, w: 214, h: 76, title: 'Create CRM Record', badge: 'POST · key', sub: 'crm_api_token · retry ×3 · idempotent' }
        ];
        edges = [
          { id: 'e-o1', source: 'webhook-order', target: 'mapper', label: 'order.created', color: '#38bdf8' },
          { id: 'e-o2', source: 'mapper', target: 'crm-upsert', label: 'mapped JSON', color: '#34d399' }
        ];
        vp = { x: 22, y: 36, zoom: 0.78 };
        return;
      }
      if (mode === 'approval-subflow') {
        nodes = [
          { id: 'req', x: 16, y: 122, w: 166, h: 66, pinned: true, title: 'Purchase Request', badge: 'Trigger', sub: 'Pinned anchor' },
          { id: 'policy', x: 216, y: 74, w: 164, h: 66, title: 'Policy Check', badge: 'Approval', sub: 'Compliance rule' },
          { id: 'manager', x: 416, y: 168, w: 168, h: 66, title: 'Manager Sign-off', badge: 'Approval', sub: 'Human approval' },
          { id: 'audit', x: 620, y: 84, w: 160, h: 66, title: 'Audit Trail', badge: 'Approval', sub: 'Signed record' },
          { id: 'fulfill', x: 816, y: 122, w: 162, h: 66, title: 'Fulfill Order', badge: 'Output', sub: 'Execute order' }
        ];
        edges = [
          { id: 'e-rp', source: 'req', target: 'policy', label: 'request', color: '#669df6' },
          { id: 'e-pm', source: 'policy', target: 'manager', label: 'compliant', color: '#7b5cf6' },
          { id: 'e-ma', source: 'manager', target: 'audit', label: 'approved', color: '#7b5cf6' },
          { id: 'e-af', source: 'audit', target: 'fulfill', label: 'cleared', color: '#34d399' }
        ];
        vp = { x: 14, y: 30, zoom: 0.68 };
        return;
      }
      if (mode === 'subflow') {
        nodes = [
          { id: 'prompt', x: 16, y: 120, w: 170, h: 66, title: 'User Prompt', badge: 'Trigger', sub: 'Chat / Webhook' },
          { id: 'exec-group', type: 'group', x: 235, y: 26, w: 224, h: 256, title: 'Parallel Execution Subflow', badge: '2 nodes', sub: 'Collapsible group' },
          { id: 'rag', parentId: 'exec-group', x: 20, y: 56, w: 184, h: 66, title: 'Vector Retriever', badge: 'RAG', sub: 'Top-8 semantic chunks' },
          { id: 'tool', parentId: 'exec-group', x: 20, y: 158, w: 184, h: 66, title: 'API Tool Runner', badge: 'Tool', sub: 'Sandboxed function call' },
          { id: 'synth', x: 515, y: 120, w: 176, h: 66, title: 'Synthesizer', badge: 'Output', sub: 'Stream final answer' }
        ];
        edges = [
          { id: 'e1', source: 'prompt', target: 'rag', label: 'semantic', color: '#7b5cf6' },
          { id: 'e2', source: 'prompt', target: 'tool', label: 'action', color: '#fbbc05' },
          { id: 'e3', source: 'rag', target: 'synth', label: 'context', color: '#34d399' },
          { id: 'e4', source: 'tool', target: 'synth', label: 'result', color: '#34d399' }
        ];
        return;
      }
      nodes = [
        { id: 'prompt', x: 16, y: 118, w: 170, h: 66, title: 'User Prompt', badge: 'Trigger', sub: 'Webhook / Chat ingress' },
        { id: 'router', x: 226, y: 118, w: 170, h: 66, title: 'Intent Router', badge: 'Router', sub: 'Classify & branch' },
        { id: 'rag', x: 444, y: 34, w: 174, h: 66, title: 'Vector Retriever', badge: 'RAG', sub: 'Top-8 semantic chunks' },
        { id: 'tool', x: 444, y: 204, w: 174, h: 66, title: 'API Tool Runner', badge: 'Tool', sub: 'Sandboxed function' },
        { id: 'synth', x: 668, y: 118, w: 174, h: 66, title: 'Synthesizer', badge: 'Output', sub: 'Stream verified answer' }
      ];
      edges = [
        { id: 'e1', source: 'prompt', target: 'router', label: 'prompt', color: '#669df6' },
        { id: 'e2', source: 'router', target: 'rag', label: 'semantic', color: '#7b5cf6' },
        { id: 'e3', source: 'router', target: 'tool', label: 'action', color: '#fbbc05' },
        { id: 'e4', source: 'rag', target: 'synth', label: 'context', color: '#34d399' },
        { id: 'e5', source: 'tool', target: 'synth', label: 'result', color: '#34d399' }
      ];
    }

    buildInitialData();

    host.innerHTML =
      '<div class="nfs-bar">' +
        '<div class="nfs-bar-left"><span class="nfs-badge">v0.8.0</span><span class="nfs-title">' + title + '</span></div>' +
        '<div class="nfs-bar-right" data-actions></div>' +
      '</div>' +
      '<div class="nfs-stage ' + (grid === 'lines' ? 'is-lines' : '') + '">' +
        '<canvas class="nfs-canvas-edges"></canvas>' +
        '<div class="nfs-viewport">' +
          '<svg class="nfs-svg" width="1" height="1"></svg>' +
          '<div class="nfs-nodes"></div>' +
          '<div class="nfs-edge-chips"></div>' +
          '<div class="nfs-peers"></div>' +
        '</div>' +
        '<div class="nfs-hud" data-hud></div>' +
        '<div class="nfs-controls">' +
          '<button type="button" class="nfs-btn" data-zoom="in">+</button>' +
          '<button type="button" class="nfs-btn" data-zoom="out">-</button>' +
          '<button type="button" class="nfs-btn" data-zoom="fit">Fit</button>' +
        '</div>' +
        '<div class="nfs-quick-slot"></div>' +
        '<div class="nfs-inspector-slot"></div>' +
        '<div class="nfs-replay-slot"></div>' +
      '</div>';

    const actionsEl = host.querySelector('[data-actions]');
    const stageEl = host.querySelector('.nfs-stage');
    const canvasEl = host.querySelector('.nfs-canvas-edges');
    const vpEl = host.querySelector('.nfs-viewport');
    const svgEl = host.querySelector('.nfs-svg');
    const nodesEl = host.querySelector('.nfs-nodes');
    const chipsEl = host.querySelector('.nfs-edge-chips');
    const peersEl = host.querySelector('.nfs-peers');
    const hudEl = host.querySelector('[data-hud]');
    const quickSlot = host.querySelector('.nfs-quick-slot');
    const inspectorSlot = host.querySelector('.nfs-inspector-slot');
    const replaySlot = host.querySelector('.nfs-replay-slot');

    function absPos(n) {
      if (!n.parentId) return { x: n.x, y: n.y };
      const p = nodes.find((x) => x.id === n.parentId);
      return p ? { x: p.x + n.x, y: p.y + n.y } : { x: n.x, y: n.y };
    }

    let measuredDims = new Map();

    function getNodeDims(n) {
      if (n.type === 'group' && groupCollapsed) return { w: n.w, h: 54 };
      const m = measuredDims.get(n.id);
      if (m && m.w > 0 && m.h > 0) return m;
      return { w: n.w, h: n.h };
    }

    function roundedPolyline(pts, radius) {
      if (pts.length < 2) return '';
      let d = 'M ' + pts[0].x + ' ' + pts[0].y;
      for (let i = 1; i < pts.length - 1; i++) {
        const prev = pts[i - 1];
        const cur = pts[i];
        const next = pts[i + 1];
        const d1 = Math.hypot(cur.x - prev.x, cur.y - prev.y);
        const d2 = Math.hypot(next.x - cur.x, next.y - cur.y);
        const r = Math.min(radius, d1 / 2, d2 / 2);
        if (r < 0.5) {
          d += ' L ' + cur.x + ' ' + cur.y;
          continue;
        }
        const p1x = cur.x - ((cur.x - prev.x) / d1) * r;
        const p1y = cur.y - ((cur.y - prev.y) / d1) * r;
        const p2x = cur.x + ((next.x - cur.x) / d2) * r;
        const p2y = cur.y + ((next.y - cur.y) / d2) * r;
        d += ' L ' + p1x + ' ' + p1y + ' Q ' + cur.x + ' ' + cur.y + ' ' + p2x + ' ' + p2y;
      }
      const last = pts[pts.length - 1];
      d += ' L ' + last.x + ' ' + last.y;
      return d;
    }

    function computePath(sx, sy, tx, ty) {
      if (edgeType === 'straight') return { d: 'M ' + sx + ' ' + sy + ' L ' + tx + ' ' + ty, lx: (sx + tx) / 2, ly: (sy + ty) / 2 };
      if (edgeType === 'smoothstep' || edgeType === 'smart') {
        if (Math.abs(ty - sy) < 1 && tx >= sx) {
          return { d: 'M ' + sx + ' ' + sy + ' L ' + tx + ' ' + ty, lx: (sx + tx) / 2, ly: sy };
        }
        const stub = 24;
        if (tx >= sx + stub * 2) {
          const mx = (sx + tx) / 2;
          const pts = [
            { x: sx, y: sy },
            { x: mx, y: sy },
            { x: mx, y: ty },
            { x: tx, y: ty }
          ];
          return { d: roundedPolyline(pts, 10), lx: mx, ly: (sy + ty) / 2 };
        }
        const midY = (sy + ty) / 2;
        const pts = [
          { x: sx, y: sy },
          { x: sx + stub, y: sy },
          { x: sx + stub, y: midY },
          { x: tx - stub, y: midY },
          { x: tx - stub, y: ty },
          { x: tx, y: ty }
        ];
        return { d: roundedPolyline(pts, 10), lx: (sx + tx) / 2, ly: midY };
      }
      const dx = Math.max(48, Math.abs(tx - sx) * 0.45);
      return { d: 'M ' + sx + ' ' + sy + ' C ' + (sx + dx) + ' ' + sy + ', ' + (tx - dx) + ' ' + ty + ', ' + tx + ' ' + ty, lx: (sx + tx) / 2, ly: (sy + ty) / 2 };
    }

    function renderActionBar() {
      if (mode === 'agent-router') {
        actionsEl.innerHTML =
          ['smart', 'bezier', 'smoothstep', 'straight'].map((t) =>
            '<button type="button" class="nfs-btn ' + (edgeType === t ? 'is-active' : '') + '" data-edge-type="' + t + '">' + t + '</button>'
          ).join('') +
          '<button type="button" class="nfs-btn" data-add-node>+ Node</button>';
      } else if (mode === 'subflow') {
        actionsEl.innerHTML =
          '<button type="button" class="nfs-btn is-primary" data-toggle-collapse>' + (groupCollapsed ? 'Expand Subflow' : 'Collapse Subflow') + '</button>' +
          '<button type="button" class="nfs-btn ' + (layoutDir === 'LR' ? 'is-active' : '') + '" data-layout="LR">Layout LR</button>' +
          '<button type="button" class="nfs-btn ' + (layoutDir === 'TB' ? 'is-active' : '') + '" data-layout="TB">Layout TB</button>';
      } else if (mode === 'stress') {
        actionsEl.innerHTML =
          [500, 1500, 5000].map((c) =>
            '<button type="button" class="nfs-btn ' + (stressCount === c ? 'is-active' : '') + '" data-stress="' + c + '">' + c + '</button>'
          ).join('') +
          '<button type="button" class="nfs-btn ' + (cullingOn ? 'is-active' : '') + '" data-toggle="culling">Culling</button>' +
          '<button type="button" class="nfs-btn ' + (lodOn ? 'is-active' : '') + '" data-toggle="lod">LOD</button>' +
          '<button type="button" class="nfs-btn ' + (canvasEdgesOn ? 'is-active' : '') + '" data-toggle="canvas">Canvas</button>';
      } else if (mode === 'code-node') {
        actionsEl.innerHTML =
          '<button type="button" class="nfs-btn is-primary" data-code-test>Run 3 Fixtures</button>' +
          '<button type="button" class="nfs-btn ' + (codePinned ? 'is-active' : '') + '" data-code-pin>' + (codePinned ? 'Pinned v1.0.0 ✓' : 'Pin v1.0.0') + '</button>' +
          '<button type="button" class="nfs-btn" data-code-reuse>Reuse in Flow B</button>' +
          '<button type="button" class="nfs-btn ' + (codeReportOpen ? 'is-active' : '') + '" data-code-report>Fixtures Report</button>';
      } else if (mode === 'crm-dedup') {
        actionsEl.innerHTML =
          '<button type="button" class="nfs-btn is-primary" data-crm-send="ORD-2026-8841">Send #8841</button>' +
          '<button type="button" class="nfs-btn" data-crm-send="ORD-2026-8842">Send #8842</button>' +
          '<button type="button" class="nfs-btn ' + (crmPreviewOpen ? 'is-active' : '') + '" data-crm-preview>Preview Request</button>' +
          '<button type="button" class="nfs-btn" data-crm-reset>Reset</button>';
      } else if (mode === 'approval-subflow') {
        actionsEl.innerHTML =
          '<button type="button" class="nfs-btn is-primary" data-sf-extract>Extract Approval</button>' +
          '<button type="button" class="nfs-btn" data-sf-reuse2>Reuse ×2</button>' +
          '<button type="button" class="nfs-btn" data-sf-undo ' + (historyStack.length === 0 ? 'disabled' : '') + '>Undo (1 Step)</button>' +
          '<button type="button" class="nfs-btn" data-sf-wire>Insert on Wire</button>' +
          '<button type="button" class="nfs-btn" data-sf-heal>Delete &amp; Heal</button>' +
          '<button type="button" class="nfs-btn" data-sf-rearrange>Rearrange</button>';
      } else if (mode === 'collab-export') {
        actionsEl.innerHTML =
          '<button type="button" class="nfs-btn is-primary" data-quick-toggle>+ Quick-Add</button>' +
          '<button type="button" class="nfs-btn ' + (peersOn ? 'is-active' : '') + '" data-peers-toggle>' + (peersOn ? 'Peers: On' : 'Live Peers') + '</button>' +
          '<button type="button" class="nfs-btn ' + (exportView === 'mermaid' ? 'is-active' : '') + '" data-export="mermaid">Mermaid</button>' +
          '<button type="button" class="nfs-btn ' + (exportView === 'svg' ? 'is-active' : '') + '" data-export="svg">SVG</button>';
      } else {
        actionsEl.innerHTML =
          '<button type="button" class="nfs-btn is-primary" data-run-trace>▶ Run AI Trace</button>' +
          '<button type="button" class="nfs-btn ' + (diffActive ? 'is-active' : '') + '" data-toggle-diff>' + (diffActive ? 'Hide Diff' : 'Compare Diff') + '</button>';
      }
    }

    function getLod() {
      if (!lodOn) return 'full';
      if (vp.zoom < 0.28) return 'minimal';
      if (vp.zoom < 0.55) return 'simplified';
      return 'full';
    }

    function render() {
      vpEl.style.transform = 'translate3d(' + vp.x + 'px, ' + vp.y + 'px, 0) scale(' + vp.zoom + ')';
      const rect = stageEl.getBoundingClientRect();
      const viewLeft = (-vp.x - 160) / vp.zoom;
      const viewTop = (-vp.y - 120) / vp.zoom;
      const viewRight = (rect.width - vp.x + 160) / vp.zoom;
      const viewBottom = (rect.height - vp.y + 120) / vp.zoom;
      const lod = getLod();
      const stepData = traceStep >= 0 ? traceScript[traceStep] : null;

      const visibleNodes = [];
      for (const n of nodes) {
        if (groupCollapsed && n.parentId === 'exec-group') continue;
        const p = absPos(n);
        if (cullingOn && mode === 'stress') {
          if (p.x + n.w < viewLeft || p.x > viewRight || p.y + n.h < viewTop || p.y > viewBottom) continue;
        }
        visibleNodes.push({ n, p });
      }

      // 1. Render nodes FIRST so we can measure exact live DOM offsetWidth / offsetHeight
      nodesEl.innerHTML = visibleNodes.map(({ n, p }) => {
        if (mode === 'stress' && lod === 'minimal') {
          return '<div class="nfs-lod-min" data-node="' + n.id + '" style="left:' + p.x + 'px;top:' + p.y + 'px"></div>';
        }
        if (mode === 'stress' && lod === 'simplified') {
          return '<div class="nfs-lod-simp" data-node="' + n.id + '" style="left:' + p.x + 'px;top:' + p.y + 'px">' + n.title + '</div>';
        }
        if (n.type === 'group') {
          const h = groupCollapsed ? 54 : n.h;
          return '<div class="nfs-group ' + (groupCollapsed ? 'is-collapsed' : '') + '" data-node="' + n.id + '" style="left:' + p.x + 'px;top:' + p.y + 'px;width:' + n.w + 'px;height:' + h + 'px">' +
            '<div class="nfs-group-head"><div><div class="nfs-node-title">' + n.title + '</div><div class="nfs-node-sub">' + (groupCollapsed ? 'Collapsed · edges re-anchored' : n.sub) + '</div></div>' +
            '<button type="button" class="nfs-group-btn" data-toggle-collapse>' + (groupCollapsed ? 'Expand' : 'Collapse') + '</button></div></div>';
        }
        if (n.type === 'subflow') {
          return '<div class="nfs-subflow" data-node="' + n.id + '" style="left:' + p.x + 'px;top:' + p.y + 'px;width:' + n.w + 'px">' +
            '<div class="nfs-port nfs-port--in" data-port-node="' + n.id + '" data-port-type="target"></div>' +
            '<div class="nfs-node-head"><span class="nfs-node-title">' + n.title + '</span><span class="nfs-node-tag">' + n.badge + '</span></div>' +
            '<div class="nfs-node-sub">' + n.sub + '</div>' +
            '<div class="nfs-subflow-ports"><span>● in: request</span><span>out: cleared ●</span></div>' +
            '<div class="nfs-port nfs-port--out" data-port-node="' + n.id + '" data-port-type="source"></div>' +
          '</div>';
        }
        const execN = stepData?.node?.[n.id] ||
          (mode === 'crm-dedup' && n.id === 'crm-upsert' && crmNodeStatus ? { status: crmNodeStatus, ms: crmNodeStatus === 'skipped' ? 2 : 76, tok: 0 } : null) ||
          (mode === 'code-node' && n.id === 'calc-price' && codeTestsPassed ? { status: 'success', ms: 4, labelOverride: codeTestsPassed } : null);
        const diffSt = diffActive ? (n.id === 'tool' ? 'added' : n.id === 'router' ? 'modified' : n.id === 'rag' ? 'removed' : '') : '';
        const diffHtml = diffSt ? '<span class="nfs-diff-badge ' + diffSt + '">' + (diffSt === 'added' ? '+ Added' : diffSt === 'modified' ? '~ Modified' : '- Removed') + '</span>' : '';
        const pinHtml = (n.pinned || (mode === 'code-node' && n.id === 'calc-price' && codePinned)) ? '<span class="nfs-pin-badge">PINNED v1.0.0</span>' : '';
        const pillHtml = execN ? '<button type="button" class="nfs-telemetry-pill" data-inspect-node="' + n.id + '"><span class="nfs-dot" data-s="' + execN.status + '"></span>' + (execN.labelOverride ? execN.labelOverride : execN.status === 'skipped' ? 'DEDUPLICATED' : (execN.ms || 0) + 'ms' + (execN.tok ? ' · ' + execN.tok + 't' : '')) + '</button>' : '';
        return '<div class="nfs-node" data-node="' + n.id + '" data-pinned="' + (n.pinned ? 'true' : '') + '" data-status="' + (execN?.status || '') + '" data-diff="' + diffSt + '" style="left:' + p.x + 'px;top:' + p.y + 'px;width:' + n.w + 'px">' +
          pinHtml + diffHtml + pillHtml +
          '<div class="nfs-port nfs-port--in" data-port-node="' + n.id + '" data-port-type="target"></div>' +
          '<div class="nfs-node-head"><span class="nfs-node-title">' + n.title + '</span><span class="nfs-node-tag">' + n.badge + '</span></div>' +
          '<div class="nfs-node-sub">' + n.sub + '</div>' +
          '<div class="nfs-port nfs-port--out" data-port-node="' + n.id + '" data-port-type="source"></div>' +
        '</div>';
      }).join('');

      // 2. Measure actual rendered DOM dimensions (unscaled offsetWidth / offsetHeight) for 0px port precision
      measuredDims = new Map();
      nodesEl.querySelectorAll('[data-node]').forEach((el) => {
        const id = el.getAttribute('data-node');
        if (id && el.offsetWidth > 0 && el.offsetHeight > 0) {
          measuredDims.set(id, { w: el.offsetWidth, h: el.offsetHeight });
        }
      });

      // 3. Resolve edges using exact measured port centers
      const nodeById = new Map(nodes.map((n) => [n.id, n]));
      const resolvedEdges = [];
      for (const e of edges) {
        let sNode = nodeById.get(e.source);
        let tNode = nodeById.get(e.target);
        if (!sNode || !tNode) continue;
        if (groupCollapsed && sNode.parentId === 'exec-group') sNode = nodeById.get('exec-group');
        if (groupCollapsed && tNode.parentId === 'exec-group') tNode = nodeById.get('exec-group');
        if (!sNode || !tNode || sNode.id === tNode.id) continue;
        const sp = absPos(sNode);
        const tp = absPos(tNode);
        const sd = getNodeDims(sNode);
        const td = getNodeDims(tNode);
        if (cullingOn && mode === 'stress') {
          if (Math.max(sp.x + sd.w, tp.x) < viewLeft || Math.min(sp.x, tp.x) > viewRight || Math.max(sp.y + sd.h, tp.y + td.h) < viewTop || Math.min(sp.y, tp.y) > viewBottom) continue;
        }
        const sx = sp.x + sd.w;
        const sy = sp.y + sd.h / 2;
        const tx = tp.x;
        const ty = tp.y + td.h / 2;
        const geom = computePath(sx, sy, tx, ty);
        const execE = stepData?.edge?.[e.id];
        let stroke = e.color || '#669df6';
        if (diffActive && e.id === 'e5') stroke = '#34d399';
        else if (execE?.active) stroke = '#38bdf8';
        else if (execE) stroke = '#34d399';
        resolvedEdges.push({ e, sx, sy, tx, ty, geom, stroke, execE });
      }

      // Render edges via Canvas 2D or SVG
      if (canvasEdgesOn) {
        svgEl.innerHTML = '';
        const dpr = window.devicePixelRatio || 1;
        canvasEl.width = Math.max(1, Math.floor(rect.width * dpr));
        canvasEl.height = Math.max(1, Math.floor(rect.height * dpr));
        const ctx = canvasEl.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, rect.width, rect.height);
          ctx.translate(vp.x, vp.y);
          ctx.scale(vp.zoom, vp.zoom);
          ctx.lineWidth = 1.6 / Math.max(0.4, vp.zoom);
          ctx.strokeStyle = 'rgba(102,157,246,0.45)';
          ctx.beginPath();
          for (const item of resolvedEdges) {
            ctx.moveTo(item.sx, item.sy);
            ctx.lineTo(item.tx, item.ty);
          }
          ctx.stroke();
        }
      } else {
        const ctx = canvasEl.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
        let svgHtml = '';
        for (const item of resolvedEdges) {
          const isPulse = animation === 'pulse' || animation === 'both' || item.execE?.active;
          const isDash = animation === 'dash' || animation === 'both' || item.execE?.active;
          svgHtml += '<path class="nfs-edge-path ' + (isDash ? 'nfs-edge-dash' : '') + '" d="' + item.geom.d + '" stroke="' + item.stroke + '" stroke-width="' + (item.execE?.active ? 2.8 : 2) + '"/>';
          if (isPulse) {
            svgHtml += '<circle r="3.8" fill="' + item.stroke + '"><animateMotion path="' + item.geom.d + '" dur="' + (item.execE?.active ? '1s' : '2.1s') + '" repeatCount="indefinite"/></circle>';
          }
        }
        if (wireDraft) {
          const g = computePath(wireDraft.sx, wireDraft.sy, wireDraft.tx, wireDraft.ty);
          svgHtml += '<path class="nfs-edge-path nfs-edge-dash" d="' + g.d + '" stroke="' + (wireDraft.snap ? '#34d399' : '#38bdf8') + '" stroke-width="2.4"/>';
          if (wireDraft.snap) {
            svgHtml += '<circle cx="' + wireDraft.tx + '" cy="' + wireDraft.ty + '" r="10" fill="none" stroke="#34d399" stroke-width="2"/>';
          }
        }
        svgEl.innerHTML = svgHtml;
      }

      // Render clickable edge payload chips in execution mode
      chipsEl.innerHTML = resolvedEdges.map((item) => {
        if (!item.execE?.label) return '';
        return '<button type="button" class="nfs-edge-chip" data-inspect-edge="' + item.e.id + '" style="left:' + item.geom.lx + 'px;top:' + item.geom.ly + 'px">{} ' + item.execE.label + '</button>';
      }).join('');

      // HUD
      const culled = Math.max(0, nodes.length - visibleNodes.length);
      hudEl.innerHTML =
        mode === 'code-node'
          ? '<span><strong style="color:#a5b4fc">' + codeFlowLabel + '</strong></span><span>· ' + codeLastMsg + '</span>'
          : mode === 'crm-dedup'
            ? '<span>CRM Records: <strong style="color:#34d399">' + crmCreated + '</strong></span><span>· Duplicates Blocked: <strong style="color:#fbbf24">' + crmDupBlocked + '</strong></span><span>· ' + crmLastMsg + '</span>'
            : '<span>DOM <strong>' + visibleNodes.length + '</strong> / ' + nodes.length + (culled > 0 ? ' (' + culled + ' culled)' : '') + '</span>' +
              '<span>· ' + resolvedEdges.length + ' edges (' + (canvasEdgesOn ? 'canvas' : 'svg') + ')</span>' +
              '<span>· LOD: <strong>' + lod + '</strong></span>' +
              '<span>· ' + Math.round(vp.zoom * 100) + '%</span>';

      // Inspector or Export Preview
      if (mode === 'code-node' && codeReportOpen) {
        const reportJson = {
          module: 'pricing-engine@1.0.0',
          pinned: codePinned,
          limits: { timeoutMs: 50, maxMemoryMb: 32, allowNetwork: false },
          fixtures: [
            { name: 'Standard order (10% tax)', total: 110, status: 'PASS' },
            { name: 'Enterprise 15% discount', total: 187, status: 'PASS' },
            { name: 'Tax-exempt EU order', total: 475, status: 'PASS' }
          ]
        };
        inspectorSlot.innerHTML =
          '<div class="nfs-inspector">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;"><strong>FIXTURE TEST REPORT</strong>' +
            '<button type="button" class="nfs-btn" data-code-report>&times;</button></div>' +
            '<pre>' + JSON.stringify(reportJson, null, 2) + '</pre>' +
          '</div>';
      } else if (mode === 'crm-dedup' && crmPreviewOpen) {
        const previewJson = {
          method: 'POST',
          url: 'https://api.crm.example/v2/records',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer <secret:crm_api_token>'
          },
          deduplicationKey: 'ORD-2026-8841',
          body: {
            externalId: 'ORD-2026-8841',
            contact: { email: 'ana@acme.io', name: 'Ana Silva' },
            deal: { amountUsd: 1290, summary: 'Order ORD-2026-8841 (enterprise)' }
          }
        };
        inspectorSlot.innerHTML =
          '<div class="nfs-inspector">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;"><strong>MAPPED REQUEST PREVIEW</strong>' +
            '<button type="button" class="nfs-btn" data-crm-preview>&times;</button></div>' +
            '<pre>' + JSON.stringify(previewJson, null, 2) + '</pre>' +
          '</div>';
      } else if (exportView) {
        let code = '';
        if (exportView === 'mermaid') {
          code = 'flowchart LR\\n' +
            nodes.map((n) => '  ' + n.id + '["' + n.title + '"]').join('\\n') + '\\n' +
            edges.map((e) => '  ' + e.source + (e.label ? ' -->|"' + e.label + '"| ' : ' --> ') + e.target).join('\\n');
        } else {
          code = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 320">\\n' +
            edges.map((e) => '  <path data-edge="' + e.id + '" stroke="' + (e.color || '#669df6') + '" />').join('\\n') + '\\n' +
            nodes.map((n) => '  <rect x="' + Math.round(n.x) + '" y="' + Math.round(n.y) + '" width="' + n.w + '" height="' + n.h + '" rx="12" /> <!-- ' + n.title + ' -->').join('\\n') + '\\n</svg>';
        }
        inspectorSlot.innerHTML =
          '<div class="nfs-inspector">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;"><strong>EXPORT · ' + exportView.toUpperCase() + '</strong>' +
            '<button type="button" class="nfs-btn" data-close-export>&times;</button></div>' +
            '<pre>' + code.replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</pre>' +
          '</div>';
      } else if (inspected && stepData) {
        const dataObj = inspected.kind === 'edge' ? stepData.edge?.[inspected.id] : stepData.node?.[inspected.id];
        if (dataObj) {
          const payload = inspected.kind === 'edge' ? dataObj.payload : dataObj.out;
          inspectorSlot.innerHTML =
            '<div class="nfs-inspector">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;"><strong>' + (inspected.kind === 'edge' ? 'EDGE PAYLOAD · ' : 'NODE TELEMETRY · ') + inspected.id + '</strong>' +
              '<button type="button" class="nfs-btn" data-close-insp>&times;</button></div>' +
              '<div style="color:#94a3b8;margin-top:4px;">Latency: ' + (dataObj.ms || 0) + 'ms' + (dataObj.tok ? ' · Tokens: ' + dataObj.tok : '') + '</div>' +
              '<pre>' + JSON.stringify(payload || { status: dataObj.status || 'ok' }, null, 2) + '</pre>' +
            '</div>';
        } else {
          inspectorSlot.innerHTML = '';
        }
      } else {
        inspectorSlot.innerHTML = '';
      }

      // Multiplayer peers & Quick-Add palette
      if (peersOn && peersEl) {
        const p1x = 270 + Math.cos(peerTick * 0.45) * 110;
        const p1y = 115 + Math.sin(peerTick * 0.45) * 65;
        const p2x = 530 + Math.sin(peerTick * 0.35) * 90;
        const p2y = 140 + Math.cos(peerTick * 0.35) * 70;
        peersEl.innerHTML =
          '<div class="nfs-peer-cursor" style="transform:translate3d(' + p1x + 'px,' + p1y + 'px,0)">' +
            '<svg width="14" height="16" viewBox="0 0 16 18"><path d="M1.5 1.5L14 8.2L8.4 9.9L5.8 15.8Z" fill="#34d399" stroke="#070812" stroke-width="1.5"/></svg>' +
            '<span class="nfs-peer-tag" style="background:#34d399">Elena · Prompt</span>' +
          '</div>' +
          '<div class="nfs-peer-cursor" style="transform:translate3d(' + p2x + 'px,' + p2y + 'px,0)">' +
            '<svg width="14" height="16" viewBox="0 0 16 18"><path d="M1.5 1.5L14 8.2L8.4 9.9L5.8 15.8Z" fill="#f59e0b" stroke="#070812" stroke-width="1.5"/></svg>' +
            '<span class="nfs-peer-tag" style="background:#f59e0b">Marco · Infra</span>' +
          '</div>';
      } else if (peersEl) {
        peersEl.innerHTML = '';
      }

      if (quickSlot) {
        quickSlot.innerHTML = quickOpen
          ? '<div class="nfs-quick-menu">' +
              '<div style="font-size:10px;font-weight:700;color:#94a3b8;padding:2px 6px;">QUICK-ADD NODE (CTRL+K)</div>' +
              '<button type="button" data-spawn-kind="AI Guardrail|Agent|Policy & PII filter">✦ AI Guardrail · Agent</button>' +
              '<button type="button" data-spawn-kind="Vector Cache|RAG|Semantic lookup">✦ Vector Cache · RAG</button>' +
              '<button type="button" data-spawn-kind="Webhook Action|Tool|HTTP POST sink">✦ Webhook Action · Tool</button>' +
            '</div>'
          : '';
      }

      // Time-Travel Replay bar
      if (mode === 'execution' && traceStep >= 0) {
        replaySlot.innerHTML =
          '<div class="nfs-replay">' +
            '<div class="nfs-replay-row">' +
              '<div style="display:flex;gap:4px;">' +
                '<button type="button" class="nfs-btn" data-step="-1">◀</button>' +
                '<button type="button" class="nfs-btn is-primary" data-play>' + (playTimer ? '❚❚' : '▶') + '</button>' +
                '<button type="button" class="nfs-btn" data-step="1">▶|</button>' +
              '</div>' +
              '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + traceScript[traceStep].label + '</span>' +
              '<span style="font-family:monospace;color:#94a3b8;">' + (traceStep + 1) + '/' + traceScript.length + '</span>' +
            '</div>' +
            '<input type="range" min="0" max="' + (traceScript.length - 1) + '" value="' + traceStep + '" data-scrub />' +
          '</div>';
      } else {
        replaySlot.innerHTML = '';
      }
    }

    function stopPlay() { if (playTimer) { clearInterval(playTimer); playTimer = null; } }
    function runTrace() {
      stopPlay();
      traceStep = 0;
      inspected = null;
      render();
      playTimer = setInterval(() => {
        if (traceStep >= traceScript.length - 1) { stopPlay(); render(); return; }
        traceStep++;
        render();
      }, 520);
    }

    function pushHistory() {
      historyStack.push({
        nodes: nodes.map((n) => ({ ...n })),
        edges: edges.map((e) => ({ ...e })),
        extractedDef,
        reuseCount,
      });
    }

    // Delegated clicks
    host.addEventListener('click', (ev) => {
      const btn = ev.target.closest('button');
      if (!btn) return;
      if (btn.hasAttribute('data-code-test')) {
        codeTestsPassed = '3/3 PASS · 4ms';
        codeReportOpen = true;
        codeLastMsg = 'All 3 sample order fixtures passed (50ms / 32MB / net:off)';
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-code-pin')) {
        codePinned = true;
        codeLastMsg = 'Pinned pricing-engine@1.0.0 (immutable checksum locked)';
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-code-reuse')) {
        codePinned = true;
        codeFlowLabel = 'Flow B · Monthly Subscriptions';
        nodes = [
          { id: 'sub-in', x: 20, y: 118, w: 184, h: 74, title: 'Monthly Renewal', badge: 'SCHEDULE', sub: '0 2 1 * * · $500 ent' },
          { id: 'calc-price', x: 266, y: 102, w: 230, h: 98, title: 'Price Calculator', badge: 'TS · v1.0.0', sub: 'Reused pinned module · total $467.50' },
          { id: 'bill-out', x: 560, y: 118, w: 180, h: 74, title: 'Billing Sync', badge: 'Billing', sub: 'Charge $467.50' }
        ];
        edges = [
          { id: 'e-b1', source: 'sub-in', target: 'calc-price', label: 'renewal', color: '#818cf8' },
          { id: 'e-b2', source: 'calc-price', target: 'bill-out', label: '$467.50', color: '#34d399' }
        ];
        codeTestsPassed = '3/3 PASS · $467.50';
        codeLastMsg = 'Reused pinned pricing-engine@1.0.0 in Flow B → computed $467.50';
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-code-report')) { codeReportOpen = !codeReportOpen; renderActionBar(); render(); return; }
      if (btn.hasAttribute('data-crm-send')) {
        const oid = btn.getAttribute('data-crm-send');
        if (crmSeen.has(oid)) {
          crmDupBlocked++;
          crmNodeStatus = 'skipped';
          crmLastMsg = 'Duplicate ' + oid + ' skipped — single record ' + crmSeen.get(oid) + ' preserved';
        } else {
          crmCreated++;
          const recId = 'CRM-REC-00' + crmCreated;
          crmSeen.set(oid, recId);
          crmNodeStatus = 'success';
          crmLastMsg = oid + ' → created ' + recId + (crmCreated === 1 ? ' (recovered after 503 retry)' : '');
        }
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-crm-preview')) { crmPreviewOpen = !crmPreviewOpen; renderActionBar(); render(); return; }
      if (btn.hasAttribute('data-crm-reset')) {
        crmSeen.clear(); crmCreated = 0; crmDupBlocked = 0; crmNodeStatus = '';
        crmLastMsg = 'Dedup cache reset — send #8841 twice to test';
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-sf-extract')) {
        const branchIds = new Set(['policy', 'manager', 'audit']);
        if (!nodes.some((n) => branchIds.has(n.id))) return;
        pushHistory();
        extractedDef = { id: 'approval-gate', name: 'Approval Gate', count: 3 };
        reuseCount = 1;
        nodes = [
          ...nodes.filter((n) => !branchIds.has(n.id)),
          { id: 'approval-gate-1', type: 'subflow', x: 340, y: 112, w: 210, h: 98, title: 'Approval Gate #1', badge: '3 nodes', sub: 'Reusable subflow' }
        ];
        edges = [
          ...edges.filter((e) => !branchIds.has(e.source) && !branchIds.has(e.target)),
          { id: 'e-sf-in', source: 'req', target: 'approval-gate-1', label: 'request', color: '#7b5cf6' },
          { id: 'e-sf-out', source: 'approval-gate-1', target: 'fulfill', label: 'cleared', color: '#34d399' }
        ];
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-sf-reuse2')) {
        if (!extractedDef) {
          host.querySelector('[data-sf-extract]')?.click();
        }
        pushHistory();
        const a = ++reuseCount;
        const b = ++reuseCount;
        nodes.push(
          { id: 'approval-gate-' + a, type: 'subflow', x: 240, y: 248, w: 210, h: 98, title: 'Approval Gate #' + a, badge: '3 nodes', sub: 'Reused instance' },
          { id: 'approval-gate-' + b, type: 'subflow', x: 500, y: 248, w: 210, h: 98, title: 'Approval Gate #' + b, badge: '3 nodes', sub: 'Reused instance' }
        );
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-sf-undo')) {
        const prev = historyStack.pop();
        if (prev) {
          nodes = prev.nodes;
          edges = prev.edges;
          extractedDef = prev.extractedDef;
          reuseCount = prev.reuseCount;
        }
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-sf-wire')) {
        const edge = edges[0];
        if (!edge) return;
        const s = nodes.find((n) => n.id === edge.source);
        const t = nodes.find((n) => n.id === edge.target);
        if (!s || !t) return;
        pushHistory();
        const nid = 'risk-' + inlineCounter++;
        nodes.push({ id: nid, x: Math.round((s.x + t.x) / 2), y: Math.round((s.y + t.y) / 2) - 24, w: 164, h: 66, title: 'Risk Scorer #' + (inlineCounter - 1), badge: 'Inline', sub: 'Inserted on wire' });
        edges = [
          ...edges.filter((e) => e.id !== edge.id),
          { id: edge.id + '_a', source: edge.source, target: nid, label: edge.label, color: '#38bdf8' },
          { id: edge.id + '_b', source: nid, target: edge.target, color: '#38bdf8' }
        ];
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-sf-heal')) {
        const middle = nodes.find((n) => n.id === 'manager') || nodes.find((n) => !n.pinned && n.id !== 'fulfill');
        if (!middle) return;
        pushHistory();
        const inc = edges.filter((e) => e.target === middle.id);
        const out = edges.filter((e) => e.source === middle.id);
        edges = edges.filter((e) => e.source !== middle.id && e.target !== middle.id);
        for (const ie of inc) {
          for (const oe of out) {
            if (ie.source !== oe.target) {
              edges.push({ id: 'e-heal-' + Date.now() + Math.random(), source: ie.source, target: oe.target, label: 'healed', color: '#34d399' });
            }
          }
        }
        nodes = nodes.filter((n) => n.id !== middle.id);
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-sf-rearrange')) {
        pushHistory();
        let laneX = 240;
        for (const n of nodes) {
          if (n.pinned) continue;
          n.x = laneX;
          n.y = 122;
          laneX += 210;
        }
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-edge-type')) { edgeType = btn.getAttribute('data-edge-type'); renderActionBar(); render(); return; }
      if (btn.hasAttribute('data-add-node')) {
        const idx = nodes.length + 1;
        nodes.push({ id: 'n-add-' + idx, x: 260 + (idx * 26) % 240, y: 260, w: 170, h: 66, title: 'Guardrail #' + idx, badge: 'Agent', sub: 'Drag port to connect' });
        render();
        return;
      }
      if (btn.hasAttribute('data-toggle-collapse')) { groupCollapsed = !groupCollapsed; renderActionBar(); render(); return; }
      if (btn.hasAttribute('data-layout')) {
        layoutDir = btn.getAttribute('data-layout');
        if (layoutDir === 'TB') {
          nodes.find((n) => n.id === 'prompt').x = 260; nodes.find((n) => n.id === 'prompt').y = 16;
          nodes.find((n) => n.id === 'exec-group').x = 235; nodes.find((n) => n.id === 'exec-group').y = 110;
          nodes.find((n) => n.id === 'synth').x = 258; nodes.find((n) => n.id === 'synth').y = 390;
        } else {
          buildInitialData();
        }
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-stress')) { stressCount = Number(btn.getAttribute('data-stress')); buildInitialData(); renderActionBar(); render(); return; }
      if (btn.getAttribute('data-toggle') === 'culling') { cullingOn = !cullingOn; renderActionBar(); render(); return; }
      if (btn.getAttribute('data-toggle') === 'lod') { lodOn = !lodOn; renderActionBar(); render(); return; }
      if (btn.getAttribute('data-toggle') === 'canvas') { canvasEdgesOn = !canvasEdgesOn; renderActionBar(); render(); return; }
      if (btn.hasAttribute('data-quick-toggle')) { quickOpen = !quickOpen; render(); return; }
      if (btn.hasAttribute('data-spawn-kind')) {
        const [lbl, badge, sub] = btn.getAttribute('data-spawn-kind').split('|');
        const id = 'qa-' + (nodes.length + 1);
        nodes.push({ id, x: 260 + (nodes.length * 32) % 260, y: 245, w: 174, h: 66, title: lbl, badge, sub });
        edges.push({ id: 'e-qa-' + nodes.length, source: 'router', target: id, label: 'auto', color: '#38bdf8' });
        quickOpen = false;
        render();
        return;
      }
      if (btn.hasAttribute('data-peers-toggle')) {
        peersOn = !peersOn;
        if (peersOn && !peerTimer) { peerTimer = setInterval(() => { peerTick++; render(); }, 380); }
        else if (!peersOn && peerTimer) { clearInterval(peerTimer); peerTimer = null; }
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-export')) {
        const next = btn.getAttribute('data-export');
        exportView = exportView === next ? null : next;
        renderActionBar(); render(); return;
      }
      if (btn.hasAttribute('data-close-export')) { exportView = null; renderActionBar(); render(); return; }
      if (btn.hasAttribute('data-run-trace')) { runTrace(); return; }
      if (btn.hasAttribute('data-toggle-diff')) { diffActive = !diffActive; renderActionBar(); render(); return; }
      if (btn.hasAttribute('data-inspect-edge')) { inspected = { kind: 'edge', id: btn.getAttribute('data-inspect-edge') }; render(); return; }
      if (btn.hasAttribute('data-inspect-node')) { inspected = { kind: 'node', id: btn.getAttribute('data-inspect-node') }; render(); return; }
      if (btn.hasAttribute('data-close-insp')) { inspected = null; render(); return; }
      if (btn.hasAttribute('data-step')) { stopPlay(); traceStep = Math.max(0, Math.min(traceScript.length - 1, traceStep + Number(btn.getAttribute('data-step')))); render(); return; }
      if (btn.hasAttribute('data-play')) {
        if (playTimer) { stopPlay(); render(); }
        else { if (traceStep >= traceScript.length - 1) traceStep = 0; playTimer = setInterval(() => { if (traceStep >= traceScript.length - 1) { stopPlay(); render(); return; } traceStep++; render(); }, 520); render(); }
        return;
      }
      const z = btn.getAttribute('data-zoom');
      if (z === 'in') { vp.zoom = Math.min(2.2, vp.zoom * 1.2); render(); }
      else if (z === 'out') { vp.zoom = Math.max(0.14, vp.zoom / 1.2); render(); }
      else if (z === 'fit') { vp = { x: 24, y: 36, zoom: mode === 'stress' ? 0.68 : 0.86 }; render(); }
    });

    host.addEventListener('input', (ev) => {
      if (ev.target && ev.target.hasAttribute('data-scrub')) {
        stopPlay();
        traceStep = Number(ev.target.value);
        render();
      }
    });

    // Pointer pan, node drag, and magnetic wire draw
    let dragMode = null;
    let dragNode = null;
    let startPt = null;
    let startObj = null;

    // Otherwise the browser uses the tap after a quick drag to stop a scroll.
    function keepTouch(ev) {
      if (dragMode && ev.cancelable) ev.preventDefault();
    }
    stageEl.addEventListener('touchmove', keepTouch, { passive: false });

    stageEl.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('button, input, .nfs-inspector, .nfs-replay, .nfs-controls')) return;
      // render() replaces the node under the finger, so its events stop bubbling.
      ev.target.addEventListener('touchmove', keepTouch, { passive: false });
      const portEl = ev.target.closest('.nfs-port--out');
      if (portEl) {
        const nid = portEl.getAttribute('data-port-node');
        const n = nodes.find((x) => x.id === nid);
        if (!n) return;
        const p = absPos(n);
        const d = getNodeDims(n);
        dragMode = 'wire';
        wireDraft = { fromId: nid, sx: p.x + d.w, sy: p.y + d.h / 2, tx: p.x + d.w, ty: p.y + d.h / 2, snap: null };
        stageEl.setPointerCapture(ev.pointerId);
        return;
      }
      const nodeEl = ev.target.closest('[data-node]');
      if (nodeEl) {
        const n = nodes.find((x) => x.id === nodeEl.getAttribute('data-node'));
        if (!n) return;
        dragMode = 'node';
        dragNode = n;
        startPt = { x: ev.clientX, y: ev.clientY };
        startObj = { x: n.x, y: n.y };
        stageEl.setPointerCapture(ev.pointerId);
        return;
      }
      dragMode = 'pan';
      startPt = { x: ev.clientX, y: ev.clientY };
      startObj = { x: vp.x, y: vp.y };
      stageEl.classList.add('is-panning');
      stageEl.setPointerCapture(ev.pointerId);
    });

    stageEl.addEventListener('pointermove', (ev) => {
      if (!dragMode) return;
      if (dragMode === 'pan') {
        vp.x = startObj.x + (ev.clientX - startPt.x);
        vp.y = startObj.y + (ev.clientY - startPt.y);
        render();
      } else if (dragMode === 'node' && dragNode) {
        dragNode.x = startObj.x + (ev.clientX - startPt.x) / vp.zoom;
        dragNode.y = startObj.y + (ev.clientY - startPt.y) / vp.zoom;
        render();
      } else if (dragMode === 'wire' && wireDraft) {
        const rect = stageEl.getBoundingClientRect();
        const fx = (ev.clientX - rect.left - vp.x) / vp.zoom;
        const fy = (ev.clientY - rect.top - vp.y) / vp.zoom;
        let snap = null;
        let bestDist = 42;
        for (const n of nodes) {
          if (n.id === wireDraft.fromId || n.type === 'group') continue;
          const p = absPos(n);
          const dims = getNodeDims(n);
          const d = Math.hypot(p.x - fx, p.y + dims.h / 2 - fy);
          if (d < bestDist) { bestDist = d; snap = { nodeId: n.id, x: p.x, y: p.y + dims.h / 2 }; }
        }
        wireDraft.snap = snap;
        wireDraft.tx = snap ? snap.x : fx;
        wireDraft.ty = snap ? snap.y : fy;
        render();
      }
    });

    function endPointer(ev) {
      if (dragMode === 'wire' && wireDraft?.snap) {
        const exists = edges.some((e) => e.source === wireDraft.fromId && e.target === wireDraft.snap.nodeId);
        if (!exists) {
          edges.push({ id: 'e-user-' + Date.now(), source: wireDraft.fromId, target: wireDraft.snap.nodeId, color: '#38bdf8' });
        }
      }
      dragMode = null;
      dragNode = null;
      wireDraft = null;
      stageEl.classList.remove('is-panning');
      try { stageEl.releasePointerCapture(ev.pointerId); } catch {}
      render();
    }

    stageEl.addEventListener('pointerup', endPointer);
    stageEl.addEventListener('pointercancel', endPointer);
    stageEl.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      const factor = Math.exp(-ev.deltaY * 0.0016);
      vp.zoom = Math.max(0.14, Math.min(2.2, vp.zoom * factor));
      render();
    }, { passive: false });

    renderActionBar();
    render();
    if (mode === 'execution') {
      // Auto-start at final step so telemetry pills, payload chips, and Time-Travel bar are visible immediately!
      traceStep = traceScript.length - 1;
      render();
    }
    if (mode === 'collab-export') {
      peerTimer = setInterval(() => { peerTick++; render(); }, 380);
    }
  });
})();
`;
