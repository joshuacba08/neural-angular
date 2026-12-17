// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

const siteDir = path.dirname(fileURLToPath(import.meta.url));
const localStorybookDist = path.resolve(siteDir, '../../dist/storybook/@neural/angular-ui');

/** @type {Record<string, string>} */
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.map': 'application/json; charset=utf-8',
};

/**
 * Serves the locally built Storybook at /_storybook/ during `astro dev`
 * and `astro preview` so newly added component stories render live without
 * waiting for a production Storybook deploy.
 */
function serveLocalStorybook() {
  /**
   * @param {{ use: (route: string, fn: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse, next: () => void) => void) => void }} middlewares
   */
  const attach = (middlewares) => {
    middlewares.use('/_storybook', (req, res, next) => {
      if (!fs.existsSync(localStorybookDist)) {
        next();
        return;
      }

      const rawPath = (req.url || '/').split('?')[0];
      const safePath = path.normalize(rawPath).replace(/^(\.\.(\/|\\|$))+/, '');
      let filePath = path.join(localStorybookDist, safePath === '/' ? 'index.html' : safePath);

      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }

      if (!filePath.startsWith(localStorybookDist) || !fs.existsSync(filePath)) {
        next();
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      res.statusCode = 200;
      res.setHeader('Content-Type', mimeTypes[ext] || 'application/octet-stream');
      fs.createReadStream(filePath).pipe(res);
    });
  };

  return {
    name: 'neural-local-storybook',
    /** @param {{ middlewares: Parameters<typeof attach>[0] }} server */
    configureServer(server) {
      attach(server.middlewares);
    },
    /** @param {{ middlewares: Parameters<typeof attach>[0] }} server */
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}

// https://astro.build/config
export default defineConfig({
  output: 'static',
  // The default, 'jsx', drops the space between a word and a tag on the next line.
  compressHTML: true,
  site: process.env.SITE_URL ?? 'https://neuralangular.oroyajs.com',
  vite: {
    plugins: [serveLocalStorybook()],
  },
});
