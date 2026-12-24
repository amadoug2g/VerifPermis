// Close-up of the instrument cluster: tell-tales after ISO 2575, lit on black glass.
import { createCtx, circle, ellipse, rrect, arc, polar, mirrorX, symbol, f } from './kit.mjs';

const zone = (x, y, w, h) => [+(x / 1200).toFixed(4), +(y / 1500).toFixed(4), +(w / 1200).toFixed(4), +(h / 1500).toFixed(4)];
const RED = '#ff453a';
const AMBER = '#ff9f0a';
const GREEN = '#30d158';
const BLUE = '#409cff';

// id, x, y, colour, name, role, look
const LIGHTS = [
  ['light_indicator', 215, 325, GREEN, 'le voyant des clignotants', 'Il clignote quand un clignotant est en marche.', 'Voyant vert en forme de flèche.'],
  ['light_highbeam', 470, 325, BLUE, 'le voyant des feux de route', 'Il signale que les feux de route sont allumés.', 'Voyant bleu, un phare avec des traits droits.'],
  ['light_rearfog', 730, 325, AMBER, 'le voyant du feu de brouillard arrière', 'Il signale que le feu de brouillard arrière est allumé.', 'Voyant orange, un phare avec des traits barrés d’une ligne ondulée.'],
  ['light_oil', 310, 620, RED, "le voyant de pression d'huile", "Il signale une pression d'huile insuffisante : il faut s'arrêter.", 'Voyant rouge en forme de burette avec une goutte.'],
  ['light_temp', 600, 620, RED, 'le voyant de température du liquide de refroidissement', "Il signale que le moteur surchauffe : il faut s'arrêter.", 'Voyant rouge, un thermomètre dans un liquide.'],
  ['light_battery', 890, 620, RED, 'le voyant de charge de la batterie', "Il signale que la batterie n'est plus rechargée.", 'Voyant rouge en forme de batterie avec deux bornes.'],
  ['light_brake', 310, 865, RED, 'le voyant de frein', 'Il signale le frein à main serré ou un défaut du circuit de freinage.', 'Voyant rouge, un point d’exclamation dans un cercle entre parenthèses.'],
  ['light_door', 600, 865, RED, 'le voyant de porte ouverte', 'Il signale une porte ou le coffre mal fermé.', 'Voyant rouge, une voiture vue de dessus portières ouvertes.'],
  ['light_belt', 890, 865, RED, 'le voyant de ceinture', "Il signale qu'une ceinture de sécurité n'est pas attachée.", 'Voyant rouge, une personne assise avec sa ceinture.'],
  ['light_tpms', 600, 1115, AMBER, 'le voyant de pression des pneus', 'Il signale un pneu sous-gonflé.', 'Voyant orange, un pneu en coupe avec un point d’exclamation.'],
];
const SIZE = { light_indicator: [180, 200], light_highbeam: [230, 200], light_rearfog: [230, 200] };

export const parts = LIGHTS.map(([id, x, y, , name, role, look]) => {
  const [w, h] = SIZE[id] ?? [250, 215];
  return {
    id, scene: 'voyants', name, role, look, frame: zone(x - w / 2, y - h / 2, w, h), corner: 0.35,
    ...(id === 'light_indicator' ? { mirrors: zone(1200 - x - w / 2, y - h / 2, w, h) } : {}),
  };
});

// Each symbol in a box of about 100 x 80 centred on (0, 0). `s` = stroked, `a` = filled areas.
const ICONS = {
  light_indicator: { a: 'M-44 0L-8 -36V-16H40Q44 -16 44 -12V12Q44 16 40 16H-8V36Z' },
  light_highbeam: { s: 'M6 -30C30 -30 48 -18 48 0C48 18 30 30 6 30C-1 14 -1 -14 6 -30Z M-11 -24H-46 M-11 -8H-46 M-11 8H-46 M-11 24H-46' },
  light_rearfog: { s: 'M-8 -30C-32 -30 -48 -18 -48 0C-48 18 -32 30 -8 30Z M8 -21H48 M8 0H48 M8 21H48 M29 -33C19 -22 39 -11 29 0C19 11 39 22 29 33' },
  light_oil: {
    s: 'M-24 -4H-2L6 4L40 -13L46 -7L16 24H-24Z M-24 3L-37 -9L-46 -1L-24 13 M-10 -4V-15 M-19 -15H-1',
    a: 'M45 4C49 11 52 15 52 18.5A7 7 0 0 1 38 18.5C38 15 41 11 45 4Z',
  },
  light_temp: {
    s: 'M0 -34V4 M0 -30H16 M0 -18H13 M0 -6H16 M-46 20Q-37 14 -28 20T-14 21 M14 21Q19 14 28 20T46 20 M-46 35Q-35 28 -23 35T0 35T23 35T46 35',
    a: 'M0 -1A11.5 11.5 0 1 1 -0.1 -1Z M-4 -34A4 4 0 0 1 4 -34V6H-4Z',
  },
  light_battery: {
    s: 'M-40 -17H40V29H-40Z M-30 -17V-28H-15V-17 M15 -17V-28H30V-17 M-28 4H-12 M12 4H28 M20 -4V12',
  },
  light_brake: {
    s: 'M0 -27A27 27 0 1 1 -0.1 -27Z M-30 -30C-48 -13 -48 13 -30 30 M30 -30C48 -13 48 13 30 30 M0 -13V4',
    a: 'M0 9.5A4.6 4.6 0 1 1 -0.1 9.5Z',
  },
  light_door: {
    s: 'M-15 -30Q-15 -40 0 -40Q15 -40 15 -30L17 28Q17 38 0 38Q-17 38 -17 28Z M-11 -15Q0 -20 11 -15L9 -5H-9Z M-9 18H9L11 27Q0 30 -11 27Z M-16 -13L-44 3L-40 10L-16 -2 M16 -13L44 3L40 10L16 -2',
  },
  light_belt: {
    a: 'M-4 -42A10.5 10.5 0 1 1 -4.1 -42Z',
    s: 'M-19 24V-8Q-19 -17 -10 -17H2Q11 -17 11 -8V12L27 14Q33 15 33 22V38 M-19 24Q-19 31 -11 31H18V40 M-28 36L30 -28',
  },
  light_tpms: {
    s: 'M-27 -31C-43 -12 -45 8 -30 25H30C45 8 43 -12 27 -31 M-30 25V34 M-15 25V34 M0 25V34 M15 25V34 M30 25V34 M0 -24V-2',
    a: 'M0 5A5.2 5.2 0 1 1 -0.1 5Z',
  },
};

export function draw() {
  const k = createCtx();
  const { lg, rg, path, line, solid, soft, shadow, inner, grain, text, clipped } = k;
  let s = '';

  // dashboard around the cluster
  s += path('M0 0H1200V1500H0Z', lg(0, 0, 0, 1500, [[0, '#171b22'], [0.5, '#1c2028'], [1, '#111318']]));
  s += grain('M0 0H1200V1500H0Z', 0.6, 0.45);
  // hood and glass
  const hood = 'M30 230C90 120 300 96 600 96C900 96 1110 120 1170 230C1196 450 1190 1040 1146 1245C900 1290 300 1290 54 1245C10 1040 4 450 30 230Z';
  s += shadow(hood, 0, 30, 30, 0.8);
  s += solid(hood, lg(100, 100, 800, 1250, [[0, '#48515f'], [0.25, '#272c36'], [1, '#161a20']]), { depth: 24, hi: 0.3, grain: 0.55 });
  s += line('M36 250C92 126 300 101 600 101C880 101 1070 122 1150 200', lg(36, 250, 1150, 200, [[0, '#d5e0f4', 0.2], [0.3, '#d5e0f4', 0.8], [1, '#d5e0f4', 0]]), 2.2);
  const glass = 'M70 250C110 172 320 152 600 152C880 152 1090 172 1130 250C1156 470 1150 1020 1112 1205C880 1240 320 1240 88 1205C50 1020 44 470 70 250Z';
  s += path(glass, '#040506', 'stroke="#000" stroke-width="10"');
  s += path(glass, rg(600, 650, 700, [[0, '#0f131b'], [0.7, '#080a0e'], [1, '#040506']]));
  s += inner(glass, '#000', 0, 24, 14, 0.9);
  s += line('M90 1204C320 1238 880 1238 1110 1204', '#7b869c', 1.5, { o: 0.6 });

  // the two dials, cut by the frame of the display: context only
  let dials = '';
  for (const [cx, dir] of [[-120, 1], [1320, -1]]) {
    const cy = 740;
    const a0 = dir > 0 ? -52 : 128;
    dials += line(arc(cx, cy, 285, a0, a0 + 104), '#2a3242', 2);
    dials += line(arc(cx, cy, 258, a0, a0 + 104), lg(0, 480, 0, 1000, [[0, '#409cff', 0], [0.5, '#6fb3ff', 0.45], [1, '#409cff', 0]]), 6, { cap: 'butt' });
    for (let i = 0; i <= 26; i++) {
      const a = a0 + i * 4;
      const [x1, y1] = polar(cx, cy, 282, a);
      const [x2, y2] = polar(cx, cy, i % 5 === 3 ? 264 : 273, a);
      dials += line(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, '#aab4c8', i % 5 === 3 ? 3 : 1.4, { o: 0.5, cap: 'butt' });
    }
  }
  for (const [t, x, y] of [['40', 100, 610], ['20', 118, 745], ['0', 100, 880], ['3', 1100, 610], ['2', 1082, 745], ['1', 1100, 880]]) dials += text(x, y + 9, t, 26, '#8d97aa', { weight: 600, o: 0.75 });
  s += clipped(glass, dials);
  s += line('M260 470C420 462 780 462 940 470', lg(260, 0, 940, 0, [[0, '#8290ab', 0], [0.5, '#8290ab', 0.35], [1, '#8290ab', 0]]), 1.5);

  const glyph = (id, x, y, color, scale, mirror = false) => {
    const { s: st, a } = ICONS[id];
    const g = (w, extra = '') =>
      `<g transform="translate(${x} ${y}) scale(${mirror ? -scale : scale} ${scale})" ${extra}>` +
      (st ? `<path d="${st}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` : '') +
      (a ? `<path d="${a}" fill="${color}"${w > 6 ? ` stroke="${color}" stroke-width="${w - 5.5}" stroke-linejoin="round"` : ''}/>` : '') +
      '</g>';
    let out = soft(ellipse(x, y, 74, 58), color, 36, 0.14);
    out += `<g filter="${k.blur(9)}" opacity=".55">${g(11)}</g>`;
    out += g(5.6);
    out += `<g style="mix-blend-mode:screen" opacity=".28">${g(1.6).replaceAll(color, '#ffffff')}</g>`;
    return out;
  };
  for (const [id, x, y, color] of LIGHTS) {
    s += glyph(id, x, y, color, id === 'light_indicator' ? 1.55 : 1.65);
    if (id === 'light_indicator') s += glyph(id, 1200 - x, y, color, 1.55, true);
  }

  // trip line at the foot of the display
  s += text(285, 1122, '048501 km', 36, '#8d97aa', { weight: 500, spacing: 2 });
  s += text(915, 1122, '21:47', 36, '#8d97aa', { weight: 500, spacing: 2 });
  for (const x of [285, 915]) s += line(`M${x - 85} 1146H${x + 85}`, '#2a3242', 1.5);

  // glass reflections
  s += clipped(glass, soft('M60 150H640C420 300 220 520 60 800Z', '#c9d8f5', 3, 0.035) + soft('M700 150H790L300 1240H210Z', '#c9d8f5', 8, 0.018));

  // top of the steering wheel, out of focus in the foreground
  const rim = 'M-40 1540C110 1350 340 1285 600 1285C860 1285 1090 1350 1240 1540';
  const rimBand = 'M-92 1530C70 1310 340 1255 600 1255C860 1255 1130 1310 1292 1530L1200 1575C1060 1410 850 1360 600 1360C350 1360 140 1410 0 1575Z';
  s += line(rim, '#000', 118, { o: 0.7, blur: 16 });
  s += `<g transform="translate(0 22)">${line(rim, '#14171c', 104, { cap: 'butt' })}${line(rim, '#252a34', 66, { blur: 9, cap: 'butt' })}<g transform="translate(0 -26)">${line(rim, '#7f8ca5', 10, { o: 0.55, blur: 7 })}</g><g transform="translate(0 30)">${line(rim, '#6d7890', 2, { dash: '10 9', o: 0.6, cap: 'butt' })}</g></g>`;
  s += grain(rimBand, 0.65, 0.4);

  return k.document(s, { top: 56, bottom: -6, left: 14, right: 14 });
}
