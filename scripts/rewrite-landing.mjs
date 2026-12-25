// The only place that adapts the landing page to the new address.
export const OLD = 'https://verif-permis.amadou-g.workers.dev/trois-points/';
export const NEW = 'https://troispoints.pages.dev/';

// [what, expected number of matches, replacement]
const RULES = [
  [`<meta property="og:url" content="${OLD}">`, 1, `<meta property="og:url" content="${NEW}">`],
  [`<meta property="og:image" content="${OLD}og.jpg">`, 1, `<meta property="og:image" content="${NEW}og.jpg">`],
  [`<link rel="canonical" href="${OLD}">`, 1, `<link rel="canonical" href="${NEW}">`],
  [' href="/"', 2, ' href="/entrainement/"'],
];

export function rewriteLanding(html) {
  let out = html;
  for (const [from, count, to] of RULES) {
    const found = out.split(from).length - 1;
    if (found !== count) {
      throw new Error(`rewrite-landing: expected ${count} of ${JSON.stringify(from)}, found ${found}. The landing page changed: update this rule.`);
    }
    out = out.split(from).join(to);
  }
  return out;
}
