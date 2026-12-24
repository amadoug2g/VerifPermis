// Usage : node content/validate.mjs
import { readFileSync } from 'node:fs';

const errors = [];
const fail = (m) => errors.push(m);

const SCENES = {
  poste: 'headlamp_level horn wheel_adjust light_stalk wiper_stalk cruise limiter fuel_gauge speedometer',
  voyants: 'light_oil light_battery light_brake light_temp light_door light_belt light_rearfog light_highbeam light_tpms light_indicator',
  console: 'hazard_switch rear_defrost windscreen_air recirc fan temperature airbag_off ac',
  capot: 'washer_fill brake_fluid coolant oil_dipstick oil_fill battery air_filter front_bulb bonnet_latch',
  avant: 'plate_front wipers_front indicator_front headlamp drl washer_jets fog_front bonnet',
  arriere: 'plate_rear plate_light wiper_rear indicator_rear brake_light rear_fog reversing_light position_rear reflector boot',
  cote: 'tyre_sidewall tyre_twi fuel_flap pressure_plate child_lock door_handle',
  habitacle: 'mirror headrest isofix vest triangle documents breathalyser seatbelt',
};
const KINDS = ['tap', 'choice', 'recall'];
const THEMES = ['interieur', 'exterieur', 'securite', 'secours'];
const LIMITS = { ask: 200, reask: 200, why: 260 };
const COMMON = ['id', 'kind', 'theme', 'ask', 'reask', 'answer', 'why', 'note'];
const BY_KIND = { tap: ['scene', 'targets'], choice: ['choices', 'correct'], recall: ['points', 'need'] };

let data;
try {
  data = JSON.parse(readFileSync(new URL('./content.json', import.meta.url), 'utf8'));
} catch (e) {
  console.error('content.json illisible :', e.message);
  process.exit(1);
}
const { SCENARIOS } = await import('../src/data/scenarios.js');

const isText = (v) => typeof v === 'string' && v.trim().length > 0;
const normalise = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

if (data.version !== 1) fail('version doit valoir 1');
const questions = data.questions ?? {};
const asks = new Map();

for (const [key, q] of Object.entries(questions)) {
  const at = (m) => fail(`${key} : ${m}`);
  if (q.id !== key) at('id différent de la clé');
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)) at('id non kebab-case ascii');
  if (!KINDS.includes(q.kind)) at('kind inconnu');
  if (!THEMES.includes(q.theme)) at('theme inconnu');
  for (const f of ['ask', 'reask', 'answer', 'why']) if (!isText(q[f])) at(`${f} manquant`);
  if ('note' in q && !isText(q.note)) at('note vide');
  const allowed = [...COMMON, ...(BY_KIND[q.kind] ?? [])];
  for (const f of Object.keys(q)) if (!allowed.includes(f)) at(`champ inattendu ${f}`);
  for (const [f, max] of Object.entries(LIMITS)) if (q[f]?.length > max) at(`${f} dépasse ${max} caractères`);

  if (q.kind === 'tap') {
    const parts = SCENES[q.scene]?.split(' ');
    if (!parts) at(`scène inconnue ${q.scene}`);
    if (!Array.isArray(q.targets) || !q.targets.length) at('targets manquant');
    else for (const t of q.targets) if (parts && !parts.includes(t)) at(`cible ${t} absente de la scène ${q.scene}`);
  }
  if (q.kind === 'choice') {
    if (!Array.isArray(q.choices) || q.choices.length < 2 || !q.choices.every(isText)) at('choices invalide');
    else if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.choices.length) at('correct hors limites');
  }
  if (q.kind === 'recall') {
    if (!Array.isArray(q.points) || !q.points.length) at('points manquant');
    else {
      for (const p of q.points) {
        if (!isText(p.text) || typeof p.required !== 'boolean') at('point invalide');
        else if (p.text.length > 60) at(`point dépasse 60 caractères : ${p.text}`);
      }
      const required = q.points.filter((p) => p.required).length;
      if ('need' in q) {
        if (!Number.isInteger(q.need) || q.need < 1 || q.need > q.points.length) at('need invalide');
        if (required) at('need présent : aucun point ne doit être required');
      } else if (!required) at('aucun point required et pas de need');
    }
  }
  const strings = [q.ask, q.reask, q.answer, q.why, q.note, ...(q.choices ?? []), ...(q.points ?? []).map((p) => p.text)];
  if (strings.some((s) => typeof s === 'string' && /[—!]|\p{Extended_Pictographic}/u.test(s))) at('tiret cadratin, point d’exclamation ou émoji');

  const n = normalise(q.ask);
  if (asks.has(n)) at(`ask identique à ${asks.get(n)}`);
  asks.set(n, key);
}

const scenarios = data.scenarios ?? [];
const used = new Set();
const byNumber = new Map();
if (scenarios.length !== 100) fail(`${scenarios.length} scénarios au lieu de 100`);
for (const s of scenarios) {
  if (byNumber.has(s.number)) fail(`scénario ${s.number} en double`);
  byNumber.set(s.number, s);
  if (s.questions?.length !== 3) { fail(`scénario ${s.number} : il faut trois questions`); continue; }
  s.questions.forEach((id, i) => {
    const q = questions[id];
    if (!q) return fail(`scénario ${s.number} : question inconnue ${id}`);
    used.add(id);
    const ok = i === 0 ? ['interieur', 'exterieur'].includes(q.theme) && q.kind !== 'recall'
      : q.theme === (i === 1 ? 'securite' : 'secours') && q.kind !== 'tap';
    if (!ok) fail(`scénario ${s.number} : ${id} n’est pas à la bonne place (geste, sécurité, secours)`);
  });
}
for (let i = 0; i < 100; i++) {
  const n = String(i).padStart(2, '0');
  if (!byNumber.has(n)) fail(`scénario ${n} absent`);
}
for (const id of Object.keys(questions)) if (!used.has(id)) fail(`${id} : question jamais utilisée`);
if (SCENARIOS.length !== 100) fail('la source ne contient pas 100 scénarios');
for (const src of SCENARIOS) {
  for (const i of [1, 2, 3]) {
    if (src[`q${i}`] && !questions[byNumber.get(src.id)?.questions?.[i - 1]]) fail(`question officielle ${src.id}.q${i} non reprise`);
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  console.error(`${errors.length} erreur(s)`);
  process.exit(1);
}
console.log(`OK : ${Object.keys(questions).length} questions, ${scenarios.length} scénarios`);
