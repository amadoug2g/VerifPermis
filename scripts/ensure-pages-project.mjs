// Creates the Pages project of the new address if it is missing, and stops the deployment
// unless its address is exactly <name>.pages.dev (Cloudflare adds a suffix to a taken name).
import { pathToFileURL } from 'node:url';
import { PAGES_PROJECT } from './addresses.mjs';

export async function ensureProject({ token, name = PAGES_PROJECT, fetch = globalThis.fetch, log = console.log }) {
  const call = async (path, init) => {
    const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, ...data };
  };
  // Only codes and messages: never an account id or a name in the log.
  const fail = (what, r) => new Error(`${what}: HTTP ${r.status} ${JSON.stringify((r.errors ?? []).map(({ code, message }) => ({ code, message })))}`);

  const accounts = await call('/accounts');
  if (accounts.status !== 200 || accounts.result?.length !== 1) throw fail('expected exactly one Cloudflare account', accounts);
  const projects = `/accounts/${accounts.result[0].id}/pages/projects`;

  let project = await call(`${projects}/${name}`);
  if (project.status === 404) {
    log(`creating the Pages project ${name}`);
    project = await call(projects, { method: 'POST', body: JSON.stringify({ name, production_branch: 'main' }) });
    if (project.status !== 200) throw fail('could not create the project (the token needs "Cloudflare Pages: Edit")', project);
  } else if (project.status !== 200) {
    throw fail('could not read the project', project);
  }
  const subdomain = project.result?.subdomain;
  if (subdomain !== `${name}.pages.dev`) {
    throw new Error(`the project's address is ${subdomain}, not ${name}.pages.dev: the name is taken. Nothing else was deployed.`);
  }
  log(`Pages project ready: ${subdomain}`);
  return subdomain;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  ensureProject({ token: process.env.CLOUDFLARE_API_TOKEN }).catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
