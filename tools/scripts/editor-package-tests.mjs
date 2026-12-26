import '@angular/compiler';
import assert from 'node:assert/strict';

import {
  DEFAULT_EMBEDDED_CHART_SPEC,
  DEFAULT_EMBEDDED_FLOW_SPEC,
  DEFAULT_NEURAL_MENTIONS,
  DEFAULT_NEURAL_SLASH_COMMANDS,
  N_EDITOR_MESSAGES_EN,
  N_EDITOR_MESSAGES_ES,
  NCalloutExtension,
  NChartBlockExtension,
  NCodeBlockExtension,
  NColumnExtension,
  NColumnsExtension,
  NCommentMarkExtension,
  NEditor,
  NEditorAiPanel,
  NEditorBlockHandle,
  NEditorBubbleMenu,
  NEditorCommentsPanel,
  NEditorContent,
  NEditorFindBar,
  NEditorMentionMenu,
  NEditorOutline,
  NEditorPresenceBar,
  NEditorRoot,
  NEditorSlashMenu,
  NEditorStatusBar,
  NEditorTableMenu,
  NEditorToolbar,
  NFlowBlockExtension,
  NMathBlockExtension,
  NMentionExtension,
  NMermaidBlockExtension,
  NToggleExtension,
  buildStandaloneExportHtml,
  computeEditorStats,
  createBroadcastChannelCollabAdapter,
  createDemoNeuralAiProvider,
  createFetchSseAiProvider,
  createNeuralEditorExtensions,
  createYjsCollabBridge,
  exportEditorHtml,
  exportEditorMarkdown,
  extractMarkdownHeadings,
  filterMentions,
  filterSlashCommands,
  findEditorMatches,
  handleEditorImageFiles,
  jsonDocToMarkdown,
  markdownToHtml,
  moveTopLevelBlock,
  printEditorPdf,
  provideNeuralEditor,
  sanitizeEditorUrl,
} from '../../packages/editor/dist/fesm2022/neuralangular-angular-editor.mjs';

// 1. All Phase 1–4 Angular components, collab adapters & exporters load cleanly under Node SSR
for (const sym of [
  NEditor,
  NEditorRoot,
  NEditorContent,
  NEditorToolbar,
  NEditorPresenceBar,
  NEditorCommentsPanel,
  NEditorFindBar,
  NEditorTableMenu,
  NEditorBlockHandle,
  NEditorBubbleMenu,
  NEditorSlashMenu,
  NEditorMentionMenu,
  NEditorAiPanel,
  NEditorOutline,
  NEditorStatusBar,
  provideNeuralEditor,
  createNeuralEditorExtensions,
  createFetchSseAiProvider,
  createDemoNeuralAiProvider,
  createBroadcastChannelCollabAdapter,
  createYjsCollabBridge,
  buildStandaloneExportHtml,
  exportEditorMarkdown,
  exportEditorHtml,
  printEditorPdf,
  moveTopLevelBlock,
  handleEditorImageFiles,
]) {
  assert.equal(typeof sym, 'function');
}

for (const ext of [
  NCalloutExtension,
  NCodeBlockExtension,
  NToggleExtension,
  NColumnsExtension,
  NColumnExtension,
  NMentionExtension,
  NMathBlockExtension,
  NMermaidBlockExtension,
  NChartBlockExtension,
  NFlowBlockExtension,
  NCommentMarkExtension,
]) {
  assert.ok(ext && typeof ext.name === 'string');
}

// 2. Markdown -> HTML rendering (Phase 1–4)
const sampleMd = `# Enterprise Spec

Assigned to @arthur.

:::chart
${JSON.stringify(DEFAULT_EMBEDDED_CHART_SPEC)}
:::

:::flow
${JSON.stringify(DEFAULT_EMBEDDED_FLOW_SPEC)}
:::

:::toggle Notes
Inside toggle
:::

$$
E = mc^2
$$`;

const html = markdownToHtml(sampleMd);
assert.ok(html.includes('data-n-chart-block=""'));
assert.ok(html.includes('data-n-flow-block=""'));

// 3. Standalone HTML export (SSR-safe)
const exportedHtml = buildStandaloneExportHtml(sampleMd, { title: 'Enterprise Spec', theme: 'light' });
assert.ok(exportedHtml.includes('<!doctype html>'));
assert.ok(exportedHtml.includes('<title>Enterprise Spec</title>'));
assert.ok(exportedHtml.includes('@media print'));

// 4. Yjs Collab Bridge unit check (mock Y.Text)
let yBuffer = '# Initial';
let observerRef = null;
const mockYText = {
  toString: () => yBuffer,
  delete: (i, l) => { yBuffer = yBuffer.slice(0, i) + yBuffer.slice(i + l); },
  insert: (i, t) => { yBuffer = yBuffer.slice(0, i) + t + yBuffer.slice(i); },
  observe: (fn) => { observerRef = fn; },
  unobserve: () => { observerRef = null; },
};

const statuses = [];
const received = [];
const bridge = createYjsCollabBridge({
  roomId: 'spec-room',
  user: { id: 'u1', name: 'Arthur', avatar: 'AR', color: '#7b5cf6' },
  yText: mockYText,
});
bridge.connect({
  onRemoteMarkdown: (md) => received.push(md),
  onPeersChange: () => {},
  onStatusChange: (s) => statuses.push(s),
});
assert.deepEqual(statuses, ['connecting', 'synced']);
bridge.broadcastMarkdown('# Updated via Yjs');
assert.equal(yBuffer, '# Updated via Yjs');
observerRef?.({}, { origin: 'remote-peer' });
// The text that the room already had arrives first.
assert.deepEqual(received, ['# Initial', '# Updated via Yjs']);
// Only the letters that change are written, without cutting an emoji in two.
yBuffer = 'One 😀 two';
const writes = [];
mockYText.delete = (i, l) => { writes.push(['delete', i, l]); yBuffer = yBuffer.slice(0, i) + yBuffer.slice(i + l); };
mockYText.insert = (i, t) => { writes.push(['insert', i, t]); yBuffer = yBuffer.slice(0, i) + t + yBuffer.slice(i); };
bridge.broadcastMarkdown('One 😁 two');
assert.equal(yBuffer, 'One 😁 two');
assert.deepEqual(writes, [['delete', 4, 2], ['insert', 4, '😁']]);
bridge.disconnect();
assert.equal(statuses.at(-1), 'offline');

// 5. Streaming AI Provider + Slash & Mention catalogs
const demoAi = createDemoNeuralAiProvider(0);
let streamed = '';
for await (const chunk of demoAi({
  action: 'summarize',
  prompt: 'Summarize',
  selectionText: 'Neural Editor v0.4.0',
  documentContext: sampleMd,
})) {
  streamed += chunk;
}
assert.ok(streamed.includes('Executive Summary'));
assert.equal(filterSlashCommands(DEFAULT_NEURAL_SLASH_COMMANDS, 'ai')[0]?.id, 'ai-assist');
assert.equal(filterMentions(DEFAULT_NEURAL_MENTIONS, 'neural')[0]?.handle, 'neural');
assert.equal(extractMarkdownHeadings(sampleMd).length, 1);
assert.ok(computeEditorStats(sampleMd, 1).words > 4);
assert.ok(jsonDocToMarkdown({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'ok' }] }] }) === 'ok');

// 6. Stability & Security assertions (URL sanitization, escaped pipes, underline round-trip, Find helper)
assert.equal(sanitizeEditorUrl('javascript:alert(1)'), '#');
assert.equal(sanitizeEditorUrl('https://neuralangular.oroyajs.com'), 'https://neuralangular.oroyajs.com');
assert.equal(sanitizeEditorUrl('data:image/png;base64,AAA', true), 'data:image/png;base64,AAA');
assert.equal(sanitizeEditorUrl('data:text/html,<script>', true), '#');
const xssHtml = markdownToHtml('[click](javascript:alert(1)) and <u>underlined</u>');
assert.ok(!xssHtml.includes('javascript:'));
assert.ok(xssHtml.includes('<u>underlined</u>'));
const escapedPipeTable = markdownToHtml('| Expr | Result |\n| --- | --- |\n| `a \\| b` | ok |');
assert.ok(escapedPipeTable.includes('a | b'));
assert.equal(typeof findEditorMatches, 'function');

// 7. Markdown that used to stop the page. The browser tests check the whole cycle
for (const md of [
  ':::',
  ':::note\ntext\n:::',
  '***bold italic*** text',
  '```c++\nint a;\n```',
  '```ts title="a"\nx\n```',
  '---foo',
  ':::info\n:::toggle A\nin\n:::\nafter\n:::',
]) {
  assert.ok(markdownToHtml(md).length > 0, md);
}
// Inputs that could take a long time.
const started = performance.now();
for (const text of ['*a ', '[', '`', '<u>', '**a_', '![', '~~ ']) markdownToHtml(text.repeat(20_000));
assert.ok(performance.now() - started < 5_000, 'Markdown took too long.');

const inline = (...content) => jsonDocToMarkdown({ type: 'paragraph', content });
const text = (value, ...marks) => ({ type: 'text', text: value, marks: marks.map((type) => ({ type })) });
assert.equal(inline(text('bold ', 'bold'), text('next')), '**bold** next');
// Marks that touch: the HTML tags are only for what Markdown cannot say.
assert.equal(inline(text('a', 'bold'), text('b')), '**a**b');
assert.equal(inline(text('a', 'italic'), text('b', 'bold', 'italic'), text('c')), '*a**b***c');
const touching = [text('( ', 'bold'), text('a', 'highlight'), text('b', 'italic', 'strike'), text('c', 'bold', 'strike')];
const touchingHtml = markdownToHtml(inline(...touching));
assert.ok(/<(em|s)><(em|s)>b/.test(touchingHtml) && touchingHtml.includes('c</'), touchingHtml);
assert.equal(inline(text('a_b * c')), 'a_b * c');
assert.equal(inline(text('*no*')), '\\*no\\*');
assert.ok(markdownToHtml('npm i @angular/core').includes('@angular/core'));
assert.ok(!markdownToHtml('npm i @angular/core').includes('n-ed-mention'));
assert.ok(markdownToHtml('[a](https://a.co/?x=1&y=__b__)').includes('href="https://a.co/?x=1&amp;y=__b__"'));

// 8. The exported file draws the blocks, or shows their source
const drawn = buildStandaloneExportHtml('$$\na < b\n$$\n\n```mermaid\nflowchart LR\n```', {
  lang: 'es',
  renderBlock: (kind, source) => (kind === 'math' ? `<math data-source="${source.length}"></math>` : undefined),
});
assert.ok(drawn.includes('<html lang="es">'));
assert.ok(drawn.includes('<math data-source="5"></math></figure>'));
assert.ok(drawn.includes('<pre><code>flowchart LR</code></pre>'));

// 9. AI answers in the formats of the most common servers
const answer = async (chunks, type) => {
  const original = globalThis.fetch;
  const encoder = new TextEncoder();
  globalThis.fetch = async () =>
    new Response(
      new ReadableStream({
        start(controller) {
          for (const chunk of chunks) controller.enqueue(typeof chunk === 'string' ? encoder.encode(chunk) : chunk);
          controller.close();
        },
      }),
      { headers: { 'content-type': type } },
    );
  try {
    let out = '';
    const provider = createFetchSseAiProvider('https://ai.test');
    for await (const part of provider({ action: 'custom', prompt: '', selectionText: '', documentContext: '' })) out += part;
    return out;
  } finally {
    globalThis.fetch = original;
  }
};
const accent = new TextEncoder().encode('ñ');
assert.equal(await answer(['One\n\n', 'Two ', accent.slice(0, 1), accent.slice(1)], 'text/plain'), 'One\n\nTwo ñ');
assert.equal(
  await answer(['data: {"choices":[{"delta":{"content":"Hel', 'lo"}}]}\n\ndata: {"choices":[{"delta":{"content":"\\n\\nyou"}}]}\n\ndata: [DONE]\n\n'], 'text/event-stream'),
  'Hello\n\nyou',
);
assert.equal(await answer(['data: {"candidates":[{"content":{"parts":[{"text":"Hi"}]}}]}\n\n'], ''), 'Hi');
assert.equal(await answer(['data: one\ndata: two\n\n'], 'text/event-stream'), 'one\ntwo');
await assert.rejects(answer(['data: {"error":{"message":"No credit"}}\n\n'], 'text/event-stream'), /No credit/);

// 10. Who joins a tab room gets the document
const room = (name) => {
  const seen = [];
  const adapter = createBroadcastChannelCollabAdapter('editor-tests', { id: name, name, avatar: name, color: '#000' });
  adapter.connect({ onRemoteMarkdown: (md) => seen.push(md), onPeersChange: () => {}, onStatusChange: () => {} });
  return { adapter, seen };
};
const ana = room('ana');
ana.adapter.broadcastMarkdown('# Shared');
const leo = room('leo');
await new Promise((done) => setTimeout(done, 100));
assert.deepEqual(leo.seen, ['# Shared']);
ana.adapter.disconnect();
leo.adapter.disconnect();

// 11. The best command goes first, without accents
assert.equal(filterSlashCommands(DEFAULT_NEURAL_SLASH_COMMANDS, 'quote')[0]?.id, 'blockquote');
assert.deepEqual(
  filterSlashCommands([{ id: 'x', title: 'Título', description: '', keywords: [], group: 'Blocks', icon: '', run: () => {} }], 'titulo').map((item) => item.id),
  ['x'],
);

// 12. The messages in Spanish are complete
assert.deepEqual(Object.keys(N_EDITOR_MESSAGES_ES).sort(), Object.keys(N_EDITOR_MESSAGES_EN).sort());
assert.deepEqual(
  Object.keys(N_EDITOR_MESSAGES_ES.commands).sort(),
  DEFAULT_NEURAL_SLASH_COMMANDS.map((command) => command.id).sort(),
);

console.log('Neural Editor package tests passed.');
