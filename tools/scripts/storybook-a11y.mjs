/**
 * Runs axe (WCAG 2.1 A and AA) on every story of the built Storybook in
 * the dark and light themes, and fails when a story has a violation, throws an
 * error or does not render.
 *
 * Usage: node tools/scripts/storybook-a11y.mjs [story-id-filter]
 */
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const storybook = join(root, 'dist/storybook/@neural/angular-ui');
const origin = 'http://storybook.test';
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const workers = 6;
const ignored = [
  // Angular CDK focus traps use hidden focusable anchors on purpose: they
  // redirect focus as soon as they receive it.
  '.cdk-focus-trap-anchor',
  // Samples of the text tokens, including the low-contrast disabled ink.
  '.n-story-token__text-swatch',
];

// Use the axe version that the Storybook accessibility panel uses.
const require = createRequire(import.meta.url);
const axePath = createRequire(
  require.resolve('@storybook/addon-a11y/package.json'),
).resolve('axe-core');

const { entries } = JSON.parse(
  await readFile(join(storybook, 'index.json'), 'utf8'),
);
const filter = process.argv[2] ?? '';
const stories = Object.values(entries).filter(
  (entry) => entry.type === 'story' && entry.id.includes(filter),
);
if (stories.length === 0) {
  throw new Error(`No stories match "${filter}".`);
}

const browser = await chromium.launch();
const failures = [];
const checks = ['dark', 'light'].flatMap((theme) =>
  stories.map((story) => ({ story, theme })),
);
const queue = [...checks];

async function check(page, { story, theme }) {
  await page.goto(
    `${origin}/iframe.html?viewMode=story&id=${story.id}&globals=theme:${theme}`,
  );
  await page.waitForFunction(() =>
    /sb-show-(main|errordisplay|nopreview)/.test(document.body.className),
  );
  if (
    !(await page.evaluate(() =>
      document.body.classList.contains('sb-show-main'),
    ))
  ) {
    return ['The story did not render.'];
  }
  // Give overlays and lazily loaded content time to settle.
  await page.waitForTimeout(500);
  // axe cannot measure contrast over a gradient, so use the plain canvas.
  await page.addStyleTag({
    content:
      'html body.sb-show-main.sb-show-main { background: var(--n-bg-canvas) !important; }',
  });
  await page.addScriptTag({ path: axePath });
  const violations = await page.evaluate(
    async ({ runOnly, ignored }) =>
      (
        await globalThis.axe.run(
          { include: ['body'], exclude: ignored },
          { runOnly },
        )
      ).violations,
    { runOnly: tags, ignored },
  );
  return violations.flatMap((violation) =>
    violation.nodes.map((node) => {
      const contrast = node.any.find((item) => item.id === 'color-contrast');
      const detail = contrast?.data?.contrastRatio
        ? ` (${contrast.data.fgColor} on ${contrast.data.bgColor}: ${contrast.data.contrastRatio}, needs ${contrast.data.expectedContrastRatio})`
        : '';
      return `${violation.id} [${violation.impact}] ${node.target.join(' ')}${detail}`;
    }),
  );
}

async function work() {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  // Serve the static build through interception so no server is needed.
  await context.route(`${origin}/**`, (route) =>
    route.fulfill({
      path: join(
        storybook,
        decodeURIComponent(new URL(route.request().url()).pathname),
      ),
    }),
  );
  const page = await context.newPage();
  let errors = [];
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
  for (let next = queue.shift(); next; next = queue.shift()) {
    let problems;
    errors = [];
    try {
      problems = await check(page, next);
    } catch (error) {
      problems = [error.message.split('\n')[0]];
    }
    problems.push(...errors.map((error) => `Error: ${error}`));
    if (problems.length > 0) {
      failures.push({ ...next, problems });
    }
  }
  await context.close();
}

await Promise.all(Array.from({ length: workers }, work));
await browser.close();

for (const { story, theme, problems } of failures.sort((a, b) =>
  a.story.id.localeCompare(b.story.id),
)) {
  console.error(`\n${story.title} › ${story.name} (${story.id}, ${theme})`);
  for (const problem of problems) {
    console.error(`  - ${problem}`);
  }
}

if (failures.length > 0) {
  console.error(
    `\nAccessibility check failed: ${failures.length} of ${checks.length} checks have problems.`,
  );
  process.exitCode = 1;
} else {
  console.log(`Accessibility check passed for ${stories.length} stories in two themes.`);
}
