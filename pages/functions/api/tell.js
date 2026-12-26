// "Me prévenir": turns the form of the home page into one e-mail to whoever makes this site.
// Nothing is stored or logged. Secrets of the Pages project: RESEND_KEY (resend.com) and MAIL_TO;
// MAIL_FROM, an address on a domain verified there, lets MAIL_TO be any inbox. RESEND_URL: tests only.
const MAX_BODY = 4096; // bytes; the form sends a few hundred
const PHONES = ['iPhone', 'Android'];
const line = (x, n) => (typeof x === 'string' ? x.replace(/[\p{Cc}\p{Cf}]+/gu, ' ').trim().slice(0, n) : '');
const EMAIL = /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\.]{2,}$/;

const seen = new Map(); // per visitor and running copy, in memory: against someone leaning on the button
const often = (ip, now = Date.now()) => {
  // whatever is older than an hour goes, for everybody, at each request
  for (const [k, times] of seen) { const left = times.filter((t) => now - t < 3600000); if (left.length) seen.set(k, left); else seen.delete(k); }
  if (seen.size > 3000) seen.clear();
  const l = [...(seen.get(ip) || []), now];
  seen.set(ip, l);
  return l.length > 5;
};

const say = (status) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

// The body, or null past the limit: it is not read further than that.
async function read(request) {
  if (Number(request.headers.get('content-length')) > MAX_BODY) return null;
  if (!request.body) return '';
  const reader = request.body.getReader(), parts = [];
  for (let size = 0; ;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY) { await reader.cancel(); return null; }
    parts.push(value);
  }
  return new Blob(parts).text();
}

/** "2027-03-05" to "5 mars 2027"; '' when not given, null when it is not a date. */
export const examDate = (x) => {
  if (x === undefined || x === null || x === '') return '';
  if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return null;
  const d = new Date(`${x}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== x) return null;
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
};

const esc = (x) => x.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const mailto = (mail) => `mailto:${esc(encodeURIComponent(mail).replace(/%40/g, '@'))}`;
const PROMISE = 'Promesse faite : un seul e-mail, le jour de la sortie.';
const where = (top) => `Demande envoyée depuis le ${top ? 'haut' : 'bas'} de la page.`;

// Tables and inline styles, because mail apps know little else. Plain colours only: a mail app
// that inverts them for its dark theme then inverts both sides, and the contrast holds.
export const look = ({ mail, phone, exam, beta, top }) => {
  const row = (k, v) => `<tr><td style="padding:16px 0 2px;font-size:14px;color:#5d6570">${k}</td></tr><tr><td style="font-size:18px;line-height:1.4;font-weight:700;color:#0E1013;word-break:break-word">${v}</td></tr>`;
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"></head><body style="margin:0;background:#eceef1">
<div style="display:none;max-height:0;overflow:hidden">${esc(mail)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#eceef1" style="background:#eceef1"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:22px;overflow:hidden;font-family:B612,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<tr><td align="center" bgcolor="#0E1013" style="background:#0E1013;padding:26px 16px"><span style="font-size:24px;font-weight:700;color:#F5F6F7"><span style="color:#30D158;letter-spacing:2px">&#9679;&#9679;&#9679;</span>&nbsp; 100&nbsp;Vérifs</span></td></tr>
<tr><td style="padding:26px 26px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td style="font-size:25px;line-height:1.2;font-weight:700;color:#0E1013">Quelqu’un attend la sortie de l’app</td></tr>
${row('E-mail', `<a href="${mailto(mail)}" style="color:#0E1013">${esc(mail)}</a>`)}${row('Téléphone', phone ? esc(phone) : 'Non précisé')}${row('Examen', exam ? esc(exam) : 'Non précisé')}${row('Test avant la sortie', beta ? 'Volontaire' : 'Non')}
<tr><td style="padding-top:26px"><a href="${mailto(mail)}?subject=100%20V%C3%A9rifs" style="display:block;padding:16px;border-radius:999px;background:#FFD21F;color:#0E1013;font-size:17px;font-weight:700;text-align:center;text-decoration:none">Lui écrire</a></td></tr>
<tr><td style="padding-top:18px;font-size:14px;line-height:1.5;color:#5d6570">${PROMISE}<br>${where(top)}</td></tr>
</table></td></tr></table></td></tr></table></body></html>`;
};

export const plain = ({ mail, phone, exam, beta, top }) => [
  'Quelqu’un attend la sortie de l’app', '',
  `E-mail : ${mail}`, `Téléphone : ${phone || 'Non précisé'}`, `Examen : ${exam || 'Non précisé'}`, `Test avant la sortie : ${beta ? 'Volontaire' : 'Non'}`, '',
  PROMISE, where(top), 'Répondre à ce message écrit à cette personne.',
].join('\n');

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return say(405);
  if (!env.RESEND_KEY || !env.MAIL_TO) return say(503);
  const raw = await read(request).catch(() => '');
  if (raw === null) return say(413);
  let o; try { o = JSON.parse(raw); } catch { return say(400); }
  const mail = line(o?.email, 254);
  if (!EMAIL.test(mail)) return say(400);
  if (o.site) return say(200); // a field no person sees: only robots fill it in. They hear that all went well
  const exam = examDate(o.exam);
  if (exam === null) return say(400);
  if (often(request.headers.get('cf-connecting-ip') || '')) return say(429);
  const phone = (Array.isArray(o.phone) ? PHONES.filter((p) => o.phone.includes(p)) : []).join(', ');
  const m = { mail, phone, exam, beta: o.beta === true, top: o.from === 'top' };
  const r = await fetch(env.RESEND_URL || 'https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { authorization: `Bearer ${env.RESEND_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || '100 Vérifs <onboarding@resend.dev>', to: [env.MAIL_TO], reply_to: mail, subject: '100 Vérifs : quelqu’un attend la sortie', text: plain(m), html: look(m) }),
  }).catch(() => null);
  return say(r?.ok ? 200 : 502);
}
