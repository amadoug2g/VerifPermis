// The only place that adapts the landing page to the new address.
import { NEW_ADDRESS as NEW } from './addresses.mjs';

export { NEW };

// [what, expected number of matches, replacement]. The first three only have to be there.
const RULES = [
  [`<meta property="og:url" content="${NEW}">`, 1],
  [`<meta property="og:image" content="${NEW}og.jpg">`, 1],
  [`<link rel="canonical" href="${NEW}">`, 1],
  [' href="/"', 2, ' href="/entrainement/"'],
];

export function rewriteLanding(html) {
  let out = html;
  for (const [from, count, to = from] of RULES) {
    const found = out.split(from).length - 1;
    if (found !== count) {
      throw new Error(`rewrite-landing: expected ${count} of ${JSON.stringify(from)}, found ${found}. The landing page changed: update this rule.`);
    }
    out = out.split(from).join(to);
  }
  return out;
}
