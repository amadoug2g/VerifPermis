// Centre stack: vents, hazard switch, climate keys, rotary controls, passenger airbag key switch.
import { createCtx, circle, ellipse, rrect, arc, polar, f } from './kit.mjs';

const zone = (x, y, w, h) => [+(x / 1200).toFixed(4), +(y / 1500).toFixed(4), +(w / 1200).toFixed(4), +(h / 1500).toFixed(4)];
const part = (id, name, role, look, frame, corner) => ({ id, scene: 'console', name, role, look, frame: zone(...frame), corner });

export const parts = [
  part('hazard_switch', 'les feux de détresse', 'Ils font clignoter les quatre clignotants pour signaler un danger.',
    'Grand bouton rouge avec un triangle, au milieu sous les aérateurs.', [465, 428, 270, 176], 0.3),
  part('windscreen_air', 'le désembuage du pare-brise', "Il envoie l'air sur le pare-brise pour enlever la buée.",
    'Touche avec un pare-brise arrondi et des flèches ondulées.', [110, 652, 232, 184], 0.25),
  part('rear_defrost', 'le dégivrage de la lunette arrière', 'Il chauffe la vitre arrière pour enlever buée et givre.',
    'Touche avec un rectangle et des flèches ondulées.', [360, 652, 232, 184], 0.25),
  part('recirc', "le recyclage de l'air", "Il isole l'habitacle de l'air extérieur.",
    'Touche avec une voiture et une flèche en boucle.', [608, 652, 232, 184], 0.25),
  part('ac', 'la climatisation', "Elle refroidit et assèche l'air, ce qui aide à désembuer.",
    'Touche marquée de deux lettres.', [858, 652, 232, 184], 0.25),
  part('temperature', 'la commande de température', "Elle règle l'air plus chaud ou plus froid.",
    'Molette ronde avec une échelle bleue et rouge.', [134, 876, 352, 318], 1),
  part('fan', 'la commande de ventilation', "Elle règle la force de l'air soufflé.",
    'Molette ronde avec des chiffres et une hélice.', [714, 876, 352, 318], 1),
  part('airbag_off', "la désactivation de l'airbag passager", 'Elle coupe l’airbag pour installer un siège enfant dos à la route.',
    'Serrure à clé avec deux positions, sur le bas de la console.', [405, 1214, 390, 206], 0.25),
];

export function draw() {
  const k = createCtx();
  const { lg, rg, path, line, solid, soft, shadow, inner, grain, text, clipped } = k;
  const ink = '#eef2f8';
  let s = '';

  // dashboard and the stack standing proud of it
  s += path('M0 0H1200V1500H0Z', lg(0, 0, 0, 1500, [[0, '#14171d'], [1, '#0f1116']]));
  s += grain('M0 0H1200V1500H0Z', 0.55, 0.45);
  const stack = 'M84 120C300 96 900 96 1116 120C1140 400 1130 900 1090 1190C1020 1230 940 1300 900 1500H300C260 1300 180 1230 110 1190C70 900 60 400 84 120Z';
  s += shadow(stack, 0, 24, 34, 0.85);
  s += solid(stack, lg(120, 100, 900, 1400, [[0, '#363d4a'], [0.35, '#22262f'], [1, '#14171c']]), { depth: 22, hi: 0.3, grain: 0.5 });
  s += soft(ellipse(330, 300, 320, 180), '#9fb0d0', 70, 0.09);

  const trim = (d, w = 4) => line(d, '#000', w + 4, { o: 0.6 }) + line(d, lg(60, 0, 1140, 0, [[0, '#e3e9f4'], [0.4, '#8b95a8'], [0.7, '#4a5262'], [1, '#8b95a8']]), w);
  s += trim('M72 396C300 378 900 378 1128 396');

  // ---- two air vents ----
  for (const x of [126, 620]) {
    const y = 150, w = 454, h = 200;
    const o = rrect(x, y, w, h, 46);
    s += shadow(o, 3, 9, 9, 0.6);
    s += path(o, lg(x, y, x + w * 0.5, y + h, [[0, '#d6deec'], [0.2, '#5d6778'], [0.6, '#242933'], [1, '#697386']]));
    const i = rrect(x + 9, y + 9, w - 18, h - 18, 38);
    s += path(i, '#050608');
    let slats = '';
    for (let j = 0; j < 5; j++) {
      const sy = y + 18 + j * 36;
      slats += path(`M${x} ${sy + 6}C${x + 150} ${sy} ${x + 300} ${sy} ${x + w} ${sy + 6}V${sy + 18}C${x + 300} ${sy + 12} ${x + 150} ${sy + 12} ${x} ${sy + 18}Z`, lg(0, sy, 0, sy + 18, [[0, '#59627300'], [0.2, '#596273'], [1, '#111318']]));
      slats += line(`M${x} ${sy + 6}C${x + 150} ${sy} ${x + 300} ${sy} ${x + w} ${sy + 6}`, '#aab6cc', 1.3, { o: 0.5 });
    }
    s += clipped(i, slats) + inner(i, '#000', 8, 18, 11, 0.85);
    s += solid(rrect(x + w / 2 - 34, y + h / 2 - 17, 68, 34, 11), lg(0, y + 80, 0, y + 120, [[0, '#5a6375'], [1, '#1a1d24']]), { depth: 7, hi: 0.45, cast: [3, 7, 6, 0.85], rim: 0.6 });
    for (let j = -12; j <= 12; j += 12) s += line(`M${x + w / 2 + j} ${y + h / 2 - 8}V${y + h / 2 + 8}`, '#050608', 3);
  }

  // ---- keys ----
  const key = (x, y, w, h, { red = false } = {}) => {
    const d = rrect(x, y, w, h, 24);
    let out = path(rrect(x - 7, y - 7, w + 14, h + 14, 30), '#050607') + line(rrect(x - 7, y - 7, w + 14, h + 14, 30), '#6a7488', 1.2, { o: 0.35 });
    out += solid(d, red
      ? lg(x, y, x + w * 0.4, y + h, [[0, '#e0493d'], [0.45, '#b3261e'], [1, '#6e100c']])
      : lg(x, y, x + w * 0.4, y + h, [[0, '#4a5262'], [0.4, '#282d37'], [1, '#171a20']]),
    { depth: 14, hi: 0.35, lo: 0.6, rim: 0.6, grain: 0.25 });
    out += clipped(d, soft(`M${x} ${y}H${x + w}V${y + h * 0.2}C${x + w * 0.6} ${y + h * 0.28} ${x + w * 0.3} ${y + h * 0.45} ${x} ${y + h * 0.55}Z`, '#fff', 2, red ? 0.08 : 0.045));
    return out;
  };

  // hazard
  s += key(486, 444, 228, 144, { red: true });
  {
    const tri = (cx, cy, r) => `M${cx} ${cy - r}L${cx + r * 1.12} ${cy + r * 0.82}H${cx - r * 1.12}Z`;
    s += `<g transform="translate(0 3)">${line(tri(600, 517, 54), '#4a0604', 12, { o: 0.8 })}</g>`;
    s += line(tri(600, 517, 54), '#fff', 11) + line(tri(600, 521, 26), '#fff', 7);
  }

  // climate keys
  const wavy = (x, y) => `M${x} ${y}C${x - 9} ${y - 9} ${x + 9} ${y - 18} ${x} ${y - 27}C${x - 9} ${y - 36} ${x + 4} ${y - 42} ${x} ${y - 46}M${x - 9} ${y - 38}L${x} ${y - 49}L${x + 9} ${y - 38}`;
  for (const cx of [226, 476, 724, 974]) s += key(cx - 100, 668, 200, 152);
  s += line('M166 772Q176 708 226 706Q276 708 286 772Q226 758 166 772Z', ink, 6.5);
  for (const dx of [-30, 0, 30]) s += line(wavy(226 + dx, 788), ink, 5.5);
  s += line(rrect(418, 710, 116, 62, 12), ink, 6.5);
  for (const dx of [-30, 0, 30]) s += line(wavy(476 + dx, 790), ink, 5.5);
  s += line('M656 768V748Q658 738 672 736L696 714Q702 708 712 708H748Q758 708 766 718L778 736Q794 740 794 752V768H780 M754 768H704 M678 768H656', ink, 6);
  s += line(circle(691, 769, 12), ink, 5.5) + line(circle(767, 769, 12), ink, 5.5);
  s += line('M790 722H734Q716 722 716 737Q716 752 734 752H748 M737 741L750 752L737 763', ink, 5.5);
  s += text(974, 764, 'A/C', 56, ink, { weight: 700, spacing: 1 });
  for (const cx of [226, 476, 724, 974]) s += path(rrect(cx - 22, 802, 44, 6, 3), '#0a0b0e') + line(`M${cx - 20} 803.5H${cx + 20}`, '#7b869c', 1, { o: 0.5 });

  s += trim('M84 866C300 852 900 852 1116 866', 3);

  // ---- rotary controls ----
  const knob = (cx, cy, angle) => {
    let out = soft(circle(cx + 10, cy + 20, 98), '#000', 14, 0.75);
    out += path(circle(cx, cy, 104), lg(cx - 90, cy - 90, cx + 90, cy + 90, [[0, '#0a0b0e'], [1, '#414958']]));
    out += path(circle(cx, cy, 96), rg(cx - 40, cy - 55, 170, [[0, '#f2f5fb'], [0.25, '#9aa4b8'], [0.6, '#4a5262'], [1, '#171a20']]));
    for (let a = 0; a < 360; a += 6) {
      const [x1, y1] = polar(cx, cy, 96, a);
      const [x2, y2] = polar(cx, cy, 78, a);
      const [x3, y3] = polar(cx, cy, 96, a + 2.4);
      const [x4, y4] = polar(cx, cy, 78, a + 2.4);
      out += line(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, '#05060a', 3.4, { o: 0.75, cap: 'butt' });
      out += line(`M${f(x3)} ${f(y3)}L${f(x4)} ${f(y4)}`, '#eef3fc', 1.1, { o: a > 150 && a < 300 ? 0.75 : 0.2, cap: 'butt' });
    }
    out += shadow(circle(cx, cy, 77), 0, 3, 3, 0.8);
    out += solid(circle(cx, cy, 77), rg(cx - 30, cy - 42, 150, [[0, '#4a5262'], [0.5, '#22262f'], [1, '#111318']]), { depth: 10, hi: 0.35, rim: 0.7, grain: 0.2 });
    for (const r of [62, 48, 34, 20]) out += line(circle(cx, cy, r), '#aab6cc', 0.9, { o: 0.13 });
    const [mx, my] = polar(cx, cy, 70, angle);
    const [nx, ny] = polar(cx, cy, 34, angle);
    out += line(`M${f(nx)} ${f(ny)}L${f(mx)} ${f(my)}`, '#000', 14) + line(`M${f(nx)} ${f(ny)}L${f(mx)} ${f(my)}`, '#fff', 8);
    return out;
  };
  // temperature: blue to red scale
  {
    const cx = 310, cy = 1040;
    for (let i = 0; i < 24; i++) {
      const a = 150 + i * 10;
      const t = i / 23;
      const mix = (a0, b0) => Math.round(a0 + (b0 - a0) * t);
      const col = t < 0.5
        ? `rgb(${Math.round(64 + 340 * t)},${Math.round(156 + 160 * t)},${Math.round(255 - 30 * t)})`
        : `rgb(${mix(230, 255)},${Math.round(236 - 2 * (t - 0.5) * 167)},${Math.round(240 - 2 * (t - 0.5) * 182)})`;
      s += line(arc(cx, cy, 126, a, a + 8.4), col, 8 + 12 * Math.abs(t - 0.5), { cap: 'butt' });
    }
    s += knob(cx, cy, 250);
    s += text(cx - 112, cy + 112, '−', 46, '#6fb3ff', { weight: 700 });
    s += text(cx + 112, cy + 112, '+', 46, '#ff6b5c', { weight: 700 });
  }
  // fan: steps and pictogram
  {
    const cx = 890, cy = 1040;
    ['0', '1', '2', '3', '4'].forEach((t, i) => {
      const [x, y] = polar(cx, cy, 134, 180 + i * 45);
      s += text(x, y + 11, t, 33, ink, { weight: 700 });
    });
    s += line(arc(cx, cy, 116, 180, 360), '#8b95a8', 2, { o: 0.6 });
    s += knob(cx, cy, 180);
    const blade = 'M2 -5C-2 -20 2 -32 14 -32C26 -32 26 -16 6 -3Z';
    s += `<g transform="translate(${cx + 118} ${cy + 100}) scale(1.25)" fill="${ink}">${[0, 90, 180, 270].map((a) => `<path d="${blade}" transform="rotate(${a})"/>`).join('')}<circle r="6"/></g>`;
  }

  // two charging ports between the knobs
  for (const x of [556, 644]) {
    s += path(rrect(x - 30, 1080, 60, 30, 14), lg(0, 1080, 0, 1110, [[0, '#07080a'], [1, '#4a5262']]));
    s += path(rrect(x - 24, 1086, 48, 18, 9), '#020304') + line(`M${x - 14} 1095H${x + 14}`, '#596273', 4);
  }
  s += text(600, 1148, 'USB-C', 18, '#77829a', { weight: 600, spacing: 3 });

  // ---- passenger airbag key switch ----
  {
    const plate = rrect(420, 1232, 360, 172, 26);
    s += path(rrect(412, 1224, 376, 188, 32), '#06070a') + line(rrect(412, 1224, 376, 188, 32), '#77829a', 1.3, { o: 0.4 });
    s += solid(plate, lg(420, 1232, 640, 1404, [[0, '#2e343f'], [1, '#15171c']]), { depth: 10, hi: 0.25, grain: 0.4 });
    s += text(600, 1270, 'PASSENGER AIRBAG', 24, ink, { weight: 700, spacing: 2 });
    s += shadow(circle(600, 1338, 48), 3, 7, 6, 0.8);
    s += path(circle(600, 1338, 50), lg(555, 1292, 648, 1386, [[0, '#f2f5fb'], [0.3, '#7b869a'], [0.6, '#22262f'], [0.85, '#8d98ab'], [1, '#2a2f39']]));
    s += solid(circle(600, 1338, 36), rg(588, 1324, 60, [[0, '#596273'], [1, '#14161c']]), { depth: 6, hi: 0.4 });
    s += `<g transform="rotate(48 600 1338)">${path(rrect(594, 1311, 12, 54, 4), '#020304')}${line('M594 1315V1361', '#aab6cc', 1.2, { o: 0.6 })}</g>`;
    s += text(510, 1350, 'OFF', 31, '#ff9f0a', { weight: 800, spacing: 1 });
    s += text(690, 1350, 'ON', 31, ink, { weight: 800, spacing: 1 });
    // child seat / airbag pictogram
    const px = 732, py = 1378;
    s += `<g transform="translate(${px - 258} ${py - 6}) scale(1.35)" fill="none" stroke="#aab4c8" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="-8" cy="-17" r="5" fill="#aab4c8"/><path d="M-13 -8L-17 8H0L6 16"/><circle cx="10" cy="-6" r="10"/></g>`;
    s += line('M500 1308L530 1318M700 1308L670 1318', '#8b95a8', 1.5, { o: 0.5 });
  }

  s += `<g style="mix-blend-mode:screen">${path('M0 0H1200V1500H0Z', rg(60, 120, 1100, [[0, '#2a3a5c', 0.2], [1, '#2a3a5c', 0]]))}</g>`;
  return k.document(s, { top: 40, bottom: 10, left: 14, right: 14 });
}
