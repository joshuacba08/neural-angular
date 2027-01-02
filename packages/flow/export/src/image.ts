import {
  drawFlow,
  pause,
  type Drawing,
  type NFlowDrawingOptions,
  type NFlowExportSource,
} from './drawing.js';
import { toDataUrl } from './resources.js';

export type { NFlowDrawingOptions, NFlowExportSource } from './drawing.js';

export type NFlowImageFormat = 'png' | 'jpeg' | 'svg';

export interface NFlowImageOptions extends NFlowDrawingOptions {
  /** Default: `'png'`. */
  format?: NFlowImageFormat;
  /** Pixels of the image for each pixel of the graph. An SVG does not need it. Default: 2. */
  scale?: number;
  /** Quality of a JPEG, from 0 to 1. Default: 0.92. */
  quality?: number;
}

export interface NFlowImage {
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
  /** It is less than the one asked for if the image was too large for the browser. */
  readonly scale: number;
  /** Images and fonts that the page could not read, and are not in it. */
  readonly missing: readonly string[];
}

/** Limits that all the browsers can take. */
const MAX_SIDE = 16384;
const MAX_PIXELS = 2 ** 26;

/**
 * Makes an image of a flow with the nodes as they look on the page, also the
 * ones out of view. The selection and the handles to edit are not in it.
 */
export async function exportFlowImage(
  flow: NFlowExportSource,
  options: NFlowImageOptions = {},
): Promise<NFlowImage> {
  const { format = 'png', signal } = options;
  const drawing = await drawFlow(flow, options);
  if (format === 'svg') {
    const { width, height } = drawing.area;
    const blob = new Blob([drawing.svg()], {
      type: 'image/svg+xml;charset=utf-8',
    });
    return { blob, width, height, scale: 1, missing: drawing.missing };
  }
  const image = await rasterize(
    drawing,
    options.scale ?? 2,
    format,
    options.quality,
  );
  signal?.throwIfAborted();
  return image;
}

/** Draws in pixels, as large as the browser can. */
export async function rasterize(
  drawing: Drawing,
  wanted: number,
  format: 'png' | 'jpeg',
  quality?: number,
): Promise<NFlowImage> {
  const { width, height } = drawing.area;
  let scale = Math.min(
    wanted,
    MAX_SIDE / width,
    MAX_SIDE / height,
    Math.sqrt(MAX_PIXELS / (width * height)),
  );
  for (;;) {
    const size = {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale)),
    };
    const svg = drawing.svg({ scale, fallback: false });
    const blob = await paint(svg, size, format, quality);
    if (blob) return { blob, ...size, scale, missing: drawing.missing };
    // A phone can have less memory for a canvas.
    scale /= 2;
    if (width * scale < 1 || height * scale < 1) {
      throw new Error('The browser could not draw the image.');
    }
  }
}

async function paint(
  svg: string,
  { width, height }: { width: number; height: number },
  format: 'png' | 'jpeg',
  quality = 0.92,
): Promise<Blob | null> {
  const image = new Image(width, height);
  // With a `blob:` address, some browsers do not let the canvas out.
  image.src = await toDataUrl(new Blob([svg], { type: 'image/svg+xml' }));
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const draw = () => {
    context.clearRect(0, 0, width, height);
    if (format === 'jpeg') {
      // Without a background, a JPEG is black.
      context.fillStyle = '#fff';
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(image, 0, 0, width, height);
  };
  draw();
  if (svg.includes('url(&quot;data:') || svg.includes('="data:')) {
    // Safari says that the image is ready before the ones inside it are.
    await pause(100);
    draw();
  }
  return new Promise((resolve) =>
    canvas.toBlob(resolve, `image/${format}`, quality),
  );
}

/** Gives a file to the person, as a download. */
export function saveFlowFile(content: Blob | string, name: string): void {
  const blob =
    typeof content === 'string'
      ? new Blob([content], { type: 'application/json' })
      : content;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  // The browser can take a moment to start the download.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
