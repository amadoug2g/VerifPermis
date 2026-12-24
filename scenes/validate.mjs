// Checks scenes.json against the contract: every part, minimum size, inside the image, no overlap.
import { readFileSync } from 'node:fs';

const EXPECTED = {
  poste: 'headlamp_level horn wheel_adjust light_stalk wiper_stalk cruise limiter fuel_gauge speedometer',
  avant: 'plate_front wipers_front indicator_front headlamp drl washer_jets fog_front bonnet',
};
const parts = JSON.parse(readFileSync(new URL('./scenes.json', import.meta.url)));
const errors = [];
for (const [scene, list] of Object.entries(EXPECTED)) {
  const here = parts.filter((p) => p.scene === scene);
  for (const id of list.split(' ')) {
    if (here.filter((p) => p.id === id).length !== 1) errors.push(`${scene}: ${id} missing or duplicated`);
  }
  const zones = here.flatMap((p) => [[p.id, p.frame], ...(p.mirrors ? [[`${p.id}*`, p.mirrors]] : [])]);
  for (const p of here) {
    for (const key of ['name', 'role', 'look']) if (!p[key]) errors.push(`${p.id}: ${key} missing`);
    if (!(p.corner >= 0 && p.corner <= 1)) errors.push(`${p.id}: corner out of range`);
  }
  for (const [id, [x, y, w, h]] of zones) {
    if (w < 0.115 || h < 0.092) errors.push(`${scene}: ${id} too small (${w} x ${h})`);
    if (x < 0 || y < 0 || x + w > 1 || y + h > 1) errors.push(`${scene}: ${id} out of the image`);
  }
  for (let i = 0; i < zones.length; i++) {
    for (let j = i + 1; j < zones.length; j++) {
      const [a, [ax, ay, aw, ah]] = zones[i];
      const [b, [bx, by, bw, bh]] = zones[j];
      if (ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah) errors.push(`${scene}: ${a} overlaps ${b}`);
    }
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`${parts.length} parts, all within the contract.`);
