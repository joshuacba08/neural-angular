import {
  getPrintLayout,
  type NFlowPrintLayout,
  type NFlowPrintLayoutOptions,
  type NFlowPrintSheet,
} from '@neuralangular/angular-flow/core';

import {
  drawFlow,
  type Drawing,
  type NFlowDrawingOptions,
  type NFlowExportSource,
} from './drawing.js';

export interface NFlowPrintOptions
  extends NFlowPrintLayoutOptions, NFlowDrawingOptions {
  /** Text at the foot of each sheet. By default, the title and the number if there are several. */
  label?: (
    sheet: NFlowPrintSheet,
    index: number,
    layout: NFlowPrintLayout,
  ) => string;
}

/** What paper has by default: no ink where there is nothing. */
export const PAPER_LOOK: NFlowDrawingOptions = {
  theme: 'light',
  background: 'transparent',
  padding: 8,
};

/**
 * Opens the print window of the browser with a flow on one or several sheets.
 * It returns how the flow is divided. `getPrintLayout()` of the core says it
 * before, for a preview.
 */
export async function printFlow(
  flow: NFlowExportSource,
  options: NFlowPrintOptions = {},
): Promise<NFlowPrintLayout> {
  const drawing = await drawFlow(flow, { ...PAPER_LOOK, ...options });
  return printDrawing(drawing, options);
}

let lastFrame: HTMLIFrameElement | null = null;

export async function printDrawing(
  drawing: Drawing,
  options: NFlowPrintOptions,
): Promise<NFlowPrintLayout> {
  const layout = getPrintLayout(drawing.area, options);
  const { paper, margin, scale, sheets } = layout;
  const label =
    options.label ??
    ((_: NFlowPrintSheet, index: number) =>
      sheets.length > 1
        ? `${options.title ? `${options.title} · ` : ''}${index + 1}/${sheets.length}`
        : '');

  lastFrame?.remove();
  const frame = document.createElement('iframe');
  lastFrame = frame;
  frame.className = 'nf-print-frame';
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  Object.assign(frame.style, {
    position: 'fixed',
    left: '-10000px',
    top: '0',
    width: `${paper.width}px`,
    height: `${paper.height}px`,
    border: '0',
  });
  document.body.append(frame);
  const page = frame.contentDocument!;
  const view = frame.contentWindow!;
  page.title = options.title || document.title;

  const style = page.createElement('style');
  const nonce = document.querySelector<HTMLElement>(
    'style[nonce], script[nonce]',
  )?.nonce;
  if (nonce) style.nonce = nonce;
  // A bit less than the sheet, because a part of a pixel more would be another sheet.
  style.textContent = `
    @page { size: ${inches(paper.width)} ${inches(paper.height)}; margin: 0; }
    html, body { margin: 0; background: #fff; }
    .sheet { position: relative; width: ${paper.width}px; height: ${paper.height - 1}px; overflow: hidden; break-after: page; break-inside: avoid; }
    .sheet:last-child { break-after: auto; }
    .area { position: absolute; inset: ${margin}px; height: ${paper.height - margin * 2}px; overflow: hidden; }
    .area img { position: absolute; max-width: none; }
    .label { position: absolute; left: ${margin}px; right: ${margin}px; bottom: ${margin / 2 - 6}px; color: #555; font: 9px/12px system-ui, sans-serif; }`;
  page.head.append(style);

  const url = URL.createObjectURL(
    new Blob([drawing.svg({ scale, fallback: false })], {
      type: 'image/svg+xml',
    }),
  );
  const images = sheets.map((sheet, index) => {
    const element = page.createElement('div');
    element.className = 'sheet';
    const area = page.createElement('div');
    area.className = 'area';
    const image = page.createElement('img');
    image.alt = '';
    image.src = url;
    Object.assign(image.style, {
      left: `${(drawing.area.x - sheet.area.x) * scale}px`,
      top: `${(drawing.area.y - sheet.area.y) * scale}px`,
    });
    area.append(image);
    element.append(area);
    const text = label(sheet, index, layout);
    // There is only room for it in the margin.
    if (text && margin >= 20) {
      const foot = page.createElement('div');
      foot.className = 'label';
      foot.textContent = text;
      element.append(foot);
    }
    page.body.append(element);
    return image;
  });
  await Promise.all(images.map((image) => image.decode()));
  if (options.signal?.aborted) {
    frame.remove();
    URL.revokeObjectURL(url);
    options.signal.throwIfAborted();
  }

  view.addEventListener('afterprint', () => {
    // Firefox still reads the page here.
    setTimeout(() => {
      frame.remove();
      URL.revokeObjectURL(url);
    }, 1000);
  });
  view.focus();
  view.print();
  return layout;
}

function inches(pixels: number): string {
  return `${(pixels / 96).toFixed(4)}in`;
}
