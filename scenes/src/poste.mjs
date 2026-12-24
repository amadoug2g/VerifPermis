// Driver's station: cluster, wheel, stalks, lower-left switch panel, column lever.
import { createCtx, circle, ellipse, rrect, arc, polar, mirrorX, symbol, horn, f } from './kit.mjs';

const zone = (x, y, w, h) => [+(x / 1200).toFixed(4), +(y / 1500).toFixed(4), +(w / 1200).toFixed(4), +(h / 1500).toFixed(4)];
const part = (id, name, role, look, frame, corner) => ({ id, scene: 'poste', name, role, look, frame: zone(...frame), corner });

export const parts = [
  part('speedometer', 'le compteur de vitesse', 'Il indique la vitesse de la voiture en kilomètres par heure.',
    'Grand cadran rond à gauche du combiné, gradué, avec une aiguille.', [313, 262, 270, 270], 1),
  part('fuel_gauge', 'la jauge de carburant', 'Elle indique la quantité de carburant qui reste dans le réservoir.',
    'Cadran rond à droite du combiné, avec une aiguille entre deux repères.', [620, 262, 270, 270], 1),
  part('light_stalk', 'la commande des feux', 'Elle allume les feux et actionne les clignotants.',
    'Levier à gauche derrière le volant, avec une bague tournante à symboles.', [58, 640, 240, 165], 0.35),
  part('wiper_stalk', 'la commande des essuie-glaces', 'Elle met en route les essuie-glaces et le lave-glace.',
    'Levier à droite derrière le volant, avec des positions gravées.', [902, 640, 240, 165], 0.35),
  part('cruise', 'le régulateur de vitesse', 'Il maintient la vitesse choisie sans toucher à l’accélérateur.',
    'Groupe de boutons sur la branche gauche du volant.', [284, 912, 166, 188], 0.3),
  part('horn', "l'avertisseur sonore", 'Il sert à signaler un danger immédiat.',
    'Grand coussin au centre du volant.', [458, 884, 284, 236], 0.5),
  part('limiter', 'le limiteur de vitesse', 'Il empêche de dépasser la vitesse choisie.',
    'Groupe de boutons sur la branche droite du volant.', [750, 912, 166, 188], 0.3),
  part('headlamp_level', 'la commande de réglage de hauteur des feux', 'Elle abaisse le faisceau quand la voiture est chargée.',
    'Molette verticale numérotée sur le bas de la planche, à gauche du volant.', [38, 1122, 180, 215], 0.2),
  part('wheel_adjust', 'la commande de réglage du volant', 'Elle débloque la colonne pour régler la hauteur et la profondeur du volant.',
    'Levier sous la colonne de direction, au-dessous du volant.', [465, 1340, 270, 142], 0.35),
];

export function draw() {
  const k = createCtx();
  const { lg, rg, path, line, solid, soft, shadow, inner, grain, text, clipped } = k;
  let s = '';

  // ---- night through the windscreen ----
  s += path('M0 0H1200V330H0Z', lg(0, 0, 0, 330, [[0, '#0E1013'], [0.6, '#151B26'], [1, '#232B3A']]));
  s += soft(ellipse(250, 215, 330, 46), '#5a6f92', 34, 0.28);
  for (const [x, y, r, c] of [[118, 196, 2.6, '#ffd7a0'], [156, 201, 1.8, '#ffd7a0'], [1010, 192, 2.4, '#dfe9ff'], [1052, 199, 1.6, '#ffb27a'], [1090, 190, 2, '#dfe9ff']]) {
    s += soft(circle(x, y, r * 4), c, 6, 0.35) + path(circle(x, y, r), c, 'opacity=".8"');
  }

  // ---- dashboard top and face ----
  const dashTop = 'M-20 262C150 214 300 206 600 206C900 206 1050 214 1220 262V1520H-20Z';
  s += solid(dashTop, lg(0, 206, 0, 700, [[0, '#2b3039'], [0.25, '#1d2128'], [1, '#14171c']]), { depth: 6, hi: 0.3, lo: 0, grain: 0.5 });
  s += line('M-20 262C150 214 300 206 600 206C900 206 1050 214 1220 262', '#8796ad', 1.6, { o: 0.5 });
  s += soft(ellipse(230, 330, 300, 90), '#8fa0bd', 50, 0.1);
  // step under the top pad
  const step = 'M-20 560C200 540 320 590 600 590C880 590 1000 540 1220 560V590C1000 570 880 622 600 622C320 622 200 570 -20 590Z';
  s += shadow(step, 0, 18, 14, 0.7);
  s += path(step, lg(0, 540, 0, 630, [[0, '#3a414d'], [0.35, '#262b33'], [1, '#111317']]));
  // satin trim
  s += line('M-20 574C200 556 320 605 600 605C880 605 1000 556 1220 574', lg(0, 0, 1200, 0, [[0, '#d8dee8'], [0.45, '#7d8796'], [1, '#3d434d']]), 3.5);

  // panel gaps of the lower dash
  for (const d of ['M-20 1062C90 1050 180 1052 250 1066', 'M1220 1062C1110 1050 1020 1052 950 1066', 'M252 1520C250 1420 244 1340 232 1250', 'M948 1520C950 1420 956 1340 968 1250']) {
    s += line(d, '#000', 3.2, { o: 0.75 }) + `<g transform="translate(0 2.6)">${line(d, '#8391aa', 1.2, { o: 0.28 })}</g>`;
  }

  // side vents
  const vent = (x, y, w, h) => {
    const o = rrect(x, y, w, h, 34);
    let v = shadow(o, 4, 10, 10, 0.6) + solid(o, lg(x, y, x + w, y + h, [[0, '#4a5261'], [0.5, '#1c2027'], [1, '#2a2f38']]), { depth: 4, hi: 0.3 });
    const i = rrect(x + 8, y + 8, w - 16, h - 16, 27);
    v += path(i, '#07080a');
    let slats = '';
    for (let j = 0; j < 4; j++) {
      const sy = y + 22 + j * ((h - 36) / 4);
      slats += path(`M${x} ${sy + 8}L${x + w} ${sy}V${sy + 9}L${x} ${sy + 17}Z`, lg(0, sy, 0, sy + 16, [[0, '#4b5260'], [1, '#14171c']]));
    }
    for (let j = 0; j < 4; j++) {
      const sy = y + 22 + j * ((h - 36) / 4);
      slats += line(`M${x} ${sy + 8}L${x + w} ${sy}`, '#9aa7be', 1.3, { o: 0.45 });
    }
    v += clipped(i, slats) + inner(i, '#000', 6, 12, 8, 0.8);
    v += solid(rrect(x + w * 0.44, y + h * 0.36, 26, h * 0.28, 9), '#353c47', { depth: 5, hi: 0.5, cast: [2, 4, 4, 0.8] });
    return v;
  };
  s += vent(54, 350, 150, 150);
  s += vent(996, 350, 150, 150);

  // ---- instrument cluster ----
  const hood = 'M236 556C222 392 250 232 338 196C420 166 502 160 600 160C698 160 780 166 862 196C950 232 978 392 964 556C850 582 350 582 236 556Z';
  s += shadow(hood, 10, 24, 24, 0.75);
  s += solid(hood, lg(236, 160, 700, 560, [[0, '#3d4552'], [0.35, '#222730'], [1, '#15181d']]), { depth: 18, hi: 0.3, lo: 0.6, grain: 0.55 });
  s += line('M240 470C232 350 264 232 342 199C424 169 502 163 600 163C690 163 760 168 830 186', lg(240, 160, 830, 470, [[0, '#cdd8ea'], [0.6, '#cdd8ea', 0.7], [1, '#cdd8ea', 0]]), 2);
  const well = 'M272 540C262 400 284 262 362 230C440 204 520 200 600 200C680 200 760 204 838 230C916 262 938 400 928 540C820 562 380 562 272 540Z';
  s += path(well, lg(0, 200, 0, 560, [[0, '#050608'], [0.5, '#0b0d11'], [1, '#12151a']]));
  s += inner(well, '#000', 0, 34, 16, 0.95);
  s += line('M274 540C380 561 820 561 926 540', '#5b6473', 1.5, { o: 0.8 });

  const dial = (cx, cy, r) => {
    let d = shadow(circle(cx, cy, r + 8), 3, 8, 8, 0.8);
    d += path(circle(cx, cy, r + 8), lg(cx - r, cy - r, cx + r, cy + r, [[0, '#eef2f8'], [0.22, '#7c8595'], [0.5, '#2a2f38'], [0.8, '#6c7484'], [1, '#262b33']]));
    d += path(circle(cx, cy, r + 2), '#050608');
    d += path(circle(cx, cy, r), rg(cx - r * 0.3, cy - r * 0.45, r * 1.7, [[0, '#232a36'], [0.55, '#10141a'], [1, '#090b0e']]));
    d += inner(circle(cx, cy, r), '#000', 6, 12, 8, 0.8);
    d += path(circle(cx, cy, r), rg(cx, cy, r, [[0, '#409cff', 0], [0.72, '#409cff', 0.02], [0.92, '#6ab0ff', 0.13], [1, '#6ab0ff', 0]]));
    return d;
  };
  const needle = (cx, cy, a, len) => {
    const [tx, ty] = polar(cx, cy, len, a);
    const [lx, ly] = polar(cx, cy, 6.5, a - 90);
    const [rx, ry] = polar(cx, cy, 6.5, a + 90);
    const [bx, by] = polar(cx, cy, -26, a);
    const d = `M${f(lx)} ${f(ly)}L${f(tx)} ${f(ty)}L${f(rx)} ${f(ry)}L${f(bx)} ${f(by)}Z`;
    let n = shadow(d, 6, 9, 4, 0.75);
    n += soft(d, '#ff453a', 6, 0.55) + path(d, '#ff453a');
    n += line(`M${f(cx)} ${f(cy)}L${f(tx)} ${f(ty)}`, '#ffd0ca', 1.4, { o: 0.9 });
    n += shadow(circle(cx, cy, 27), 4, 7, 5, 0.7);
    n += path(circle(cx, cy, 27), rg(cx - 9, cy - 11, 38, [[0, '#5d6676'], [0.45, '#20242c'], [1, '#0b0d10']]));
    n += line(arc(cx, cy, 25.5, 180, 290), '#c9d3e4', 1.6, { o: 0.7 });
    return n;
  };
  const glass = (cx, cy, r) =>
    clipped(circle(cx, cy, r), soft(`M${cx - r} ${cy - r}H${cx + r}V${cy - r * 0.55}C${cx + r * 0.2} ${cy - r * 0.35} ${cx - r * 0.45} ${cy - r * 0.05} ${cx - r} ${cy + r * 0.3}Z`, '#cfdcf5', 3, 0.065));

  // speedometer
  {
    const cx = 448, cy = 397, r = 124;
    s += dial(cx, cy, r);
    s += line(arc(cx, cy, r - 9, 135, 405), '#9fb4d8', 1.2, { o: 0.35, cap: 'butt' });
    for (let v = 0; v <= 220; v += 10) {
      const a = 135 + (v / 220) * 270;
      const major = v % 20 === 0;
      const [x1, y1] = polar(cx, cy, r - 12, a);
      const [x2, y2] = polar(cx, cy, r - (major ? 28 : 21), a);
      s += line(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, major ? '#f5f6f7' : '#8a93a3', major ? 3.2 : 1.6, { cap: 'butt' });
      if (v % 40 === 0 || v === 220) {
        if (v === 200) continue;
        const [tx, ty] = polar(cx, cy, r - 47, a);
        s += text(tx, ty + 8, v, 22, '#eef1f6', { weight: 600 });
      }
    }
    s += text(cx, cy - 40, 'km/h', 17, '#a9b0ba', { weight: 500 });
    s += path(rrect(cx - 50, cy + 72, 100, 28, 6), '#040506') + text(cx, cy + 92, '048501', 19, '#cfe0ff', { weight: 500, spacing: 2 });
    s += needle(cx, cy, 135 + (52 / 220) * 270, r - 20);
    s += glass(cx, cy, r);
  }
  // fuel gauge
  {
    const cx = 755, cy = 397, r = 124;
    s += dial(cx, cy, r);
    for (let i = 0; i <= 8; i++) {
      const a = 200 + i * 17.5;
      const major = i % 4 === 0;
      const [x1, y1] = polar(cx, cy, r - 12, a);
      const [x2, y2] = polar(cx, cy, r - (major ? 34 : 25), a);
      s += line(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, major ? '#f5f6f7' : '#8a93a3', major ? 4 : 2, { cap: 'butt' });
    }
    s += line(arc(cx, cy, r - 7, 200, 221), '#ff9f0a', 6, { cap: 'butt' });
    s += text(cx - 72, cy - 6, '0', 26, '#eef1f6');
    s += text(cx + 72, cy - 6, '1/1', 26, '#eef1f6');
    s += symbol('fuel', cx - 4, cy + 63, 70, '#eef1f6', 7);
    s += path(`M${cx + 41} ${cy + 63}l-11 -9v18Z`, '#eef1f6');
    s += needle(cx, cy, 302, r - 24);
    s += glass(cx, cy, r);
  }
  s += soft('M500 205H700V214H500Z', '#cfdcf5', 6, 0.08);

  // ---- stalks ----
  const stalk = (side) => {
    const m = (d) => (side < 0 ? d : mirrorX(d));
    const X = (x) => (side < 0 ? x : 1200 - x);
    let g = '';
    const arm = m('M470 800C420 768 370 742 290 726L272 796C352 812 410 844 462 884Z');
    g += shadow(arm, 6, 22, 14, 0.8);
    g += solid(arm, lg(X(340), 728, X(320), 830, [[0, '#4c5565'], [0.35, '#262b34'], [1, '#0d0f12']]), { depth: 10, grain: 0.3 });
    // grip
    const grip = m('M296 680L112 664C80 661 66 684 64 717C62 752 74 778 106 780L280 800C304 802 314 778 316 742C318 706 314 682 296 680Z');
    g += shadow(grip, 8, 26, 16, 0.85);
    g += path(grip, lg(0, 664, 0, 800, [[0, '#4a5260'], [0.12, '#77829a'], [0.3, '#353c49'], [0.62, '#1d2128'], [0.86, '#101216'], [1, '#272c35']]));
    g += grain(grip, 0.3);
    // rotating collar with knurling
    const collar = m('M222 672L138 666C130 700 128 746 134 782L218 792C232 750 234 712 222 672Z');
    g += path(collar, lg(0, 665, 0, 792, [[0, '#5b6577'], [0.14, '#8d99ae'], [0.34, '#404857'], [0.7, '#1b1f26'], [1, '#2a303a']]));
    g += line(m('M222 672C234 712 232 750 218 792'), '#000', 3, { o: 0.8 });
    g += line(m('M138 666C130 700 128 746 134 782'), '#000', 3, { o: 0.8 });
    g += line(m('M225 673C237 712 235 750 221 792'), '#aab6cc', 1.2, { o: 0.5 });
    // end cap ribs
    let ribs = '';
    for (let i = 0; i < 11; i++) {
      const y = 672 + i * 10.4;
      ribs += line(m(`M66 ${y + 2}C86 ${y} 100 ${y} 114 ${y + 1}`), '#000', 3.6, { o: 0.75 });
      ribs += line(m(`M66 ${y + 5}C86 ${y + 3} 100 ${y + 3} 114 ${y + 4}`), '#aeb9ce', 1.2, { o: i < 6 ? 0.55 : 0.18 });
    }
    g += clipped(grip, ribs);
    g += line(m('M116 665C110 700 110 746 116 780'), '#000', 3, { o: 0.85 });
    g += line(m('M112 664L296 680'), '#d6e0f2', 1.5, { o: 0.65 });
    return g;
  };
  const ink = '#eef2f8';
  s += stalk(-1);
  s += text(176, 693, '0', 19, ink, { weight: 700 });
  s += text(178, 715, 'AUTO', 15, ink, { weight: 700 });
  s += symbol('position', 179, 735, 32, ink, 8);
  s += symbol('lowBeam', 182, 763, 33, '#8df0a6', 9);
  s += path('M222 714l13 -7v15Z', ink);
  s += stalk(1);
  s += symbol('wiper', 938, 734, 50, ink, 7);
  for (const [t, y, sz] of [['2', 692, 18], ['1', 712, 18], ['INT', 732, 15], ['0', 753, 18], ['AUTO', 772, 13]]) {
    s += text(1014, y + 2, t, sz, ink, { weight: 700 });
  }
  s += path('M1048 725l-12 -7v14Z', ink);
  s += symbol('washer', 1100, 724, 42, ink, 7);

  // ---- column shroud, behind the wheel ----
  const column = 'M440 760C500 725 700 725 760 760L748 1080C735 1210 708 1300 690 1372C640 1392 560 1392 510 1372C492 1300 465 1210 452 1080Z';
  s += shadow(column, 14, 26, 24, 0.8);
  s += solid(column, lg(440, 0, 760, 0, [[0, '#3a414d'], [0.3, '#242932'], [1, '#0e1014']]), { depth: 22, hi: 0.2, lo: 0.7, grain: 0.5 });
  for (const [d, c, o, w] of [['M446 808C520 782 680 782 754 808', '#000', 0.85, 3.2], ['M446 811C520 785 680 785 754 811', '#8c99b2', 0.35, 1.2]]) s += line(d, c, w, { o });
  s += line('M494 1290C540 1308 660 1308 706 1290', '#000', 3, { o: 0.8 });
  s += line('M494 1293C540 1311 660 1311 706 1293', '#7b8596', 1.2, { o: 0.45 });

  // ---- column adjust lever ----
  {
    const stem = 'M556 1350C556 1330 644 1330 644 1350L636 1412H564Z';
    s += solid(stem, lg(556, 0, 644, 0, [[0, '#4b5362'], [1, '#14171c']]), { depth: 8 });
    const lever = 'M500 1394C540 1376 660 1376 700 1394C722 1404 724 1430 708 1452C668 1478 532 1478 492 1452C476 1430 478 1404 500 1394Z';
    s += shadow(lever, 8, 20, 14, 0.85);
    s += solid(lever, lg(490, 1376, 640, 1490, [[0, '#6a7486'], [0.4, '#343a46'], [1, '#191c22']]), { depth: 16, hi: 0.45, lo: 0.65, grain: 0.35, rim: 0.7 });
    s += line('M502 1451C550 1470 650 1470 698 1451', '#000', 2.4, { o: 0.65 });
    // steering wheel with a double arrow
    const icon = '#dfe5ee';
    s += `<g fill="none" stroke="${icon}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".95"><circle cx="578" cy="1422" r="20"/><path d="M558 1420Q578 1412 598 1420M578 1426V1442"/><circle cx="578" cy="1422" r="4"/><path d="M632 1402V1444M622 1412L632 1401L642 1412M622 1434L632 1445L642 1434"/></g>`;
  }

  // ---- headlamp level panel ----
  {
    const plate = 'M20 1112C90 1102 178 1104 218 1116C232 1180 232 1270 222 1338C160 1356 80 1356 20 1346Z';
    s += shadow(plate, 8, 14, 14, 0.75);
    s += solid(plate, lg(20, 1105, 220, 1350, [[0, '#3b424f'], [0.5, '#222730'], [1, '#171a20']]), { depth: 9, hi: 0.3, grain: 0.45, rim: 0.45 });
    // housing of the wheel
    const slot = rrect(132, 1136, 66, 184, 22);
    s += path(rrect(127, 1131, 76, 194, 27), lg(127, 1131, 203, 1325, [[0, '#12151a'], [1, '#5a6476']]));
    s += path(slot, '#040506');
    const wheel = rrect(141, 1143, 48, 170, 14);
    s += path(wheel, lg(0, 1143, 0, 1313, [[0, '#101216'], [0.18, '#3b424f'], [0.42, '#97a2b6'], [0.55, '#707a8c'], [0.82, '#2a2f38'], [1, '#0b0d10']]));
    let knurl = '';
    for (const [y, h] of [[1150, 3], [1158, 4], [1168, 5.5], [1180, 7], [1195, 8.5], [1212, 9.5], [1230, 9.5], [1248, 8.5], [1264, 7], [1277, 5.5], [1288, 4], [1297, 3]]) {
      knurl += path(`M141 ${y}H189V${y + h * 0.55}H141Z`, '#050607', 'opacity=".72"');
      knurl += path(`M141 ${y + h * 0.55}H189V${y + h * 0.55 + 1.6}H141Z`, '#dbe4f4', 'opacity=".4"');
    }
    s += clipped(wheel, knurl) + inner(wheel, '#000', 8, 0, 5, 0.6) + inner(wheel, '#000', -8, 0, 5, 0.5);
    s += inner(slot, '#000', 4, 14, 7, 0.55);
    s += symbol('lowBeam', 76, 1158, 54, ink, 7.5);
    for (const [t, y] of [['0', 1210], ['1', 1243], ['2', 1274], ['3', 1302]]) {
      s += text(103, y, t, 27, t === '0' ? ink : '#b9c1ce', { weight: 700 });
    }
    s += path('M119 1193l11 7l-11 7Z', '#ff9f0a');
  }
  // lower dash, right: engine start button
  {
    const o = circle(1070, 1180, 50);
    s += shadow(o, 6, 10, 10, 0.7) + path(circle(1070, 1180, 58), lg(1020, 1130, 1120, 1240, [[0, '#8b95a8'], [0.5, '#1d2128'], [1, '#4d5564']]));
    s += solid(o, rg(1055, 1160, 90, [[0, '#2e343f'], [1, '#111317']]), { depth: 8 });
    s += text(1070, 1176, 'START', 19, '#d7dde8', { weight: 700, spacing: 1 });
    s += text(1070, 1199, 'STOP', 19, '#d7dde8', { weight: 700, spacing: 1 });
    s += soft(rrect(1052, 1209, 36, 4, 2), '#ff9f0a', 3) + path(rrect(1055, 1210, 30, 3, 1.5), '#ffbe55');
  }

  // ---- steering wheel ----
  const rimLine = 'M400 1249C306 1183 252 1080 252 965C252 773 408 617 600 617C792 617 948 773 948 965C948 1080 894 1183 800 1249C748 1286 688 1290 600 1290C512 1290 452 1286 400 1249Z';
  const stroke = (color, w, extra = '') => `<path d="${rimLine}" fill="none" stroke="${color}" stroke-width="${w}" ${extra}/>`;
  s += `<g transform="translate(12 30)" opacity=".6" filter="${k.blur(16)}">${stroke('#000', 74)}</g>`;

  // spokes
  const spokeL = 'M482 914C420 932 356 930 272 902C262 960 264 1040 284 1108C362 1088 420 1098 488 1122Z';
  const spokeB = 'M486 1090C500 1150 508 1215 498 1284L556 1294C562 1240 560 1180 552 1128Z';
  for (const d of [spokeL, mirrorX(spokeL), spokeB, mirrorX(spokeB)]) {
    s += shadow(d, 8, 18, 12, 0.7);
    s += solid(d, lg(260, 900, 700, 1300, [[0, '#353c48'], [0.5, '#1f232b'], [1, '#14171c']]), { depth: 12, hi: 0.3, grain: 0.45 });
  }
  const satin = lg(250, 900, 950, 1300, [[0, '#f0f4fa'], [0.3, '#8e99ab'], [0.6, '#4b5362'], [1, '#9aa4b6']]);
  s += line('M284 1103C362 1083 422 1094 484 1116C500 1150 508 1215 500 1280', satin, 5);
  s += line('M916 1103C838 1083 778 1094 716 1116C700 1150 692 1215 700 1280', satin, 5);

  // rim: leather torus built from stacked strokes
  s += stroke('#0a0b0d', 76);
  const layers = [[70, '#121419', 0, 0], [60, '#181b21', -1, -2], [48, '#1f232b', -2, -4], [34, '#272c36', -4, -6], [20, '#303643', -5, -8]];
  for (const [w, c, dx, dy] of layers) s += `<g transform="translate(${dx} ${dy})" filter="${k.blur(4)}">${stroke(c, w)}</g>`;
  const rimArea = `${circle(600, 953, 386)}`;
  // specular and bounce light, limited to the leather
  const ringMask = k.add('rimmask', (id) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="1500">${stroke('#fff', 73)}</mask>`);
  let light = '';
  light += line(arc(600, 965, 362, 168, 292), lg(240, 1000, 750, 620, [[0, '#dbe6fa', 0], [0.4, '#dbe6fa', 0.95], [0.8, '#dbe6fa', 0.5], [1, '#dbe6fa', 0]]), 12, { blur: 6, o: 0.55 });
  light += line(arc(600, 965, 368, 190, 265), lg(240, 900, 600, 600, [[0, '#fff', 0], [0.5, '#fff', 0.9], [1, '#fff', 0]]), 2.5, { blur: 1.2, o: 0.8 });
  light += line(arc(600, 965, 326, 330, 400), '#8ea3c8', 6, { blur: 4, o: 0.35 });
  light += line(arc(600, 965, 322, 190, 260), '#000', 10, { blur: 6, o: 0.4 });
  s += `<g mask="url(#${ringMask})">${light}<rect width="1200" height="1500" fill="none"/></g>`;
  s += `<g mask="url(#${ringMask})">${grain(rimArea, 0.55, 0.45)}</g>`;
  // stitching along the inner edge
  const stitch = 'M420 1224C338 1166 281 1070 281 965C281 789 424 646 600 646C776 646 919 789 919 965C919 1070 862 1166 780 1224';
  s += line(stitch, '#000', 3, { o: 0.7 });
  s += line(stitch, '#8a93a5', 1.8, { dash: '9 8', o: 0.75, cap: 'butt' });
  // twelve o'clock marker and grip seams
  for (const a of [218, 322, 130, 50]) {
    const [x1, y1] = polar(600, 965, 314, a);
    const [x2, y2] = polar(600, 965, 385, a);
    s += line(`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`, '#000', 2.4, { o: 0.8 });
  }

  s += line(arc(600, 965, 384, 265.5, 274.5), '#000', 2.4, { o: 0.5 });
  s += clipped(rrect(592, 578, 16, 82, 0), stroke('#4a5262', 66, 'opacity=".3"') + line(arc(600, 965, 370, 260, 280), '#cfdaf0', 4, { blur: 2, o: 0.45 }));
  s += line('M592 582V650M608 582V650', '#050607', 1.6, { o: 0.6 });

  // ---- spoke switch pods ----
  const pod = (side) => {
    const m = (d) => (side < 0 ? d : mirrorX(d));
    const X = (x) => (side < 0 ? x : 1200 - x);
    const body = m('M306 930C340 924 410 934 438 946C452 990 452 1040 440 1078C404 1070 348 1072 308 1084C292 1040 290 974 306 930Z');
    let g = path(body, '#050607', `stroke="#050607" stroke-width="8" stroke-linejoin="round"`);
    g += solid(body, lg(X(300), 925, X(440), 1085, [[0, '#454d5b'], [0.4, '#252a33'], [1, '#171a20']]), { depth: 7, hi: 0.45, rim: 0.55 });
    g += line(m('M298 981C340 976 400 980 447 991'), '#050607', 4.5);
    g += line(m('M300 1032C340 1026 400 1028 448 1036'), '#050607', 4.5);
    g += line(m('M298 985C340 980 400 984 447 995'), '#aab6cc', 1.2, { o: 0.45 });
    g += line(m('M300 1036C340 1030 400 1032 448 1040'), '#aab6cc', 1.2, { o: 0.45 });
    return g;
  };
  // speed symbol: a dial with its needle
  const gauge = (x, y) => `<g transform="translate(${x} ${y})" fill="none" stroke="${ink}" stroke-width="3.6" stroke-linecap="round"><path d="M-19 10A21 21 0 1 1 19 10"/><path d="M0 1L11 -10"/><circle cx="0" cy="2" r="3.4" fill="${ink}"/><path d="M-19 -2h6M0 -20v6M19 -2h-6" stroke-width="2.4"/></g>`;
  s += pod(-1);
  s += gauge(360, 956) + `<path d="M390 952l18 0m-7 -7l8 7l-8 7" fill="none" stroke="${ink}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  s += text(370, 1014, 'CRUISE', 22, ink, { weight: 700, spacing: 0.5 });
  s += text(344, 1063, 'SET−', 18, ink, { weight: 700 }) + text(406, 1063, 'RES+', 18, ink, { weight: 700 });
  s += line('M375 1045V1076', '#050607', 3);
  s += pod(1);
  s += gauge(824, 958) + line('M850 942V972', '#ff9f0a', 6) + line('M850 942V972', '#ffd391', 2);
  s += text(830, 1017, 'LIM', 29, ink, { weight: 800, spacing: 1.5 });
  s += text(830, 1064, 'OK', 19, ink, { weight: 700 });
  for (const [x] of [[304], [896]]) s += soft(circle(x, 1010, 2), '#30D158', 2, 0);

  // ---- airbag hub ----
  const hub = 'M482 896C530 876 670 876 718 896C742 908 746 950 738 1006C728 1076 700 1122 668 1130C630 1140 570 1140 532 1130C500 1122 472 1076 462 1006C454 950 458 908 482 896Z';
  s += shadow(hub, 8, 18, 14, 0.8);
  s += path(hub, '#050607', 'stroke="#050607" stroke-width="10"');
  s += solid(hub, lg(470, 880, 720, 1140, [[0, '#424a58'], [0.3, '#2a303a'], [0.75, '#1b1f26'], [1, '#14171c']]), { depth: 24, hi: 0.3, lo: 0.55, grain: 0.55, rim: 0.5 });
  s += soft(ellipse(556, 928, 74, 28), '#c3d0e8', 20, 0.1);
  // emboss without any brand mark
  s += `<g transform="translate(1.5 2.5)">${horn(600, 1006, 96, '#000', 0.8)}</g>` + horn(600, 1006, 96, '#98a3b6', 0.95);
  s += text(600, 1102, 'AIRBAG', 15, '#8e97a8', { weight: 600, spacing: 4 });

  // cool ambient light from the top left
  s += `<g style="mix-blend-mode:screen">${path('M0 0H1200V1500H0Z', rg(80, 180, 1000, [[0, '#2a3a5c', 0.22], [1, '#2a3a5c', 0]]))}</g>`;

  return k.document(s, { top: 96, bottom: -6, left: 22, right: 22 });
}
