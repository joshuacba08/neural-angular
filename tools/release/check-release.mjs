/**
 * Stops an npm publish unless the release tag matches the package version, and
 * its commit is on main and passed CI there. The publish workflows run it as:
 *
 *   node tools/release/check-release.mjs <package folder> <tag prefix>
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const [folder, prefix] = process.argv.slice(2);
const {
  GITHUB_API_URL: api = 'https://api.github.com',
  GITHUB_REF_NAME: ref,
  GITHUB_REF_TYPE: refType,
  GITHUB_REPOSITORY: repository,
  GITHUB_TOKEN: token,
} = process.env;

const { version } = JSON.parse(readFileSync(`${folder}/package.json`, 'utf8'));
const tag = `${prefix}${version}`;
if (refType !== 'tag' || ref !== tag) {
  stop(`Version ${version} is published from the tag ${tag}, not from ${ref}.`);
}

const commit = git('rev-parse', 'HEAD');
try {
  git('merge-base', '--is-ancestor', commit, 'origin/main');
} catch {
  stop(`The commit ${commit} is not on main.`);
}

const query = new URLSearchParams({
  branch: 'main',
  event: 'push',
  head_sha: commit,
});
const response = await fetch(
  `${api}/repos/${repository}/actions/workflows/ci.yml/runs?${query}`,
  { headers: token ? { authorization: `Bearer ${token}` } : {} },
);
if (!response.ok) {
  stop(`GitHub did not return the CI runs (HTTP ${response.status}).`);
}
const [run] = (await response.json()).workflow_runs;
if (!run) {
  stop(
    `CI did not run on main for ${commit}. Tag the last commit of a push to main.`,
  );
}
if (run.status !== 'completed') {
  stop(
    `CI has not finished. Run this job again when it passes: ${run.html_url}`,
  );
}
if (run.conclusion !== 'success') {
  stop(`CI did not pass (${run.conclusion}): ${run.html_url}`);
}
console.log(`${tag} is on main and passed CI: ${run.html_url}`);

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

function stop(message) {
  console.error(`::error::${message}`);
  process.exit(1);
}
