import { execFileSync } from 'node:child_process';
import { blocks } from '../../data/blocks';
import { blockFiles, root } from '../../lib/block-files';

export function getStaticPaths() {
  return blocks.map((block) => ({
    params: { slug: block.slug },
    props: { block },
  }));
}

export function GET({ props }: { props: { block: (typeof blocks)[number] } }) {
  const archive = execFileSync(
    'tar',
    ['-czf', '-', ...blockFiles(props.block)],
    {
      cwd: root,
      timeout: 10000,
    },
  );
  return new Response(new Uint8Array(archive), {
    headers: { 'Content-Type': 'application/gzip' },
  });
}
