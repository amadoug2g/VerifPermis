// Runs before every wrangler command on the root wrangler.toml ([build] command), so that
// ci.yml and Cloudflare's Git integration publish the same thing on the old address:
// the page that hands learners over to the new one, and only once that one is official.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { NEW_ADDRESS } from './addresses.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const run = (command, args) => {
  const { status } = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
  if (status !== 0) process.exit(status || 1);
};

const command = process.env.WRANGLER_COMMAND; // unset on old wrangler versions: treated as a deploy
const branch = process.env.WORKERS_CI_BRANCH; // set by Cloudflare's builder
const local = command === 'dev' || command === 'types';
const otherBranch = branch && branch !== 'main';

if (otherBranch && command === 'deploy') {
  console.error(`wrangler-build: refusing to deploy from the branch ${branch}: only main deploys.`);
  process.exit(1);
}
if (local || otherBranch) {
  run('npm', ['run', 'build']); // the trainer as it is
} else {
  const target = process.env.NEW_ADDRESS || NEW_ADDRESS;
  run('bash', [`${root}scripts/check-new-address.sh`, target.replace(/\/$/, ''), '--official']);
  run(process.execPath, [`${root}scripts/build-old.mjs`]);
}
