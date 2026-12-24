// The same hatchback from behind.
import { createCtx, circle, ellipse, rrect, mirrorX, f } from './kit.mjs';
import { BODY, sym, both, backdrop, tyres, paintBase, mirrors, edges, plate } from './car.mjs';

const zone = (x, y, w, h) => [+(x / 1200).toFixed(4), +(y / 1500).toFixed(4), +(w / 1200).toFixed(4), +(h / 1500).toFixed(4)];
const part = (id, name, role, look, frame, corner, mir) => ({
  id, scene: 'arriere', name, role, look, frame: zone(...frame), corner, ...(mir ? { mirrors: zone(...mir) } : {}),
});

export const parts = [
  part('wiper_rear', "l'essuie-glace arrière", 'Il nettoie la vitre arrière.',
    'Une lame sombre au bas de la vitre arrière.', [430, 560, 340, 144], 0.3),
  part('indicator_rear', 'le clignotant arrière', 'Il prévient les usagers qui suivent d’un changement de direction.',
    'Bloc orange à l’extrémité extérieure du feu arrière.', [78, 738, 140, 148], 0.4, [982, 738, 140, 148]),
  part('brake_light', 'le feu stop', 'Il s’allume au freinage pour prévenir ceux qui suivent.',
    'Grand bloc rouge au milieu du feu arrière.', [219, 738, 140, 148], 0.4, [841, 738, 140, 148]),
  part('position_rear', 'le feu de position arrière', 'Il signale la présence de la voiture la nuit.',
    'Fine signature rouge du côté intérieur du feu arrière.', [360, 738, 140, 148], 0.4, [700, 738, 140, 148]),
  part('boot', 'le coffre', 'Il contient les bagages et les équipements.',
    'Grand panneau peint entre les feux, avec sa poignée.', [504, 726, 192, 164], 0.3),
  part('plate_light', "l'éclairage de la plaque", 'Il rend la plaque arrière lisible la nuit.',
    'Deux petites lampes blanches dans une moulure sombre.', [440, 892, 320, 140], 0.4),
  part('plate_rear', 'la plaque d’immatriculation arrière', 'Elle identifie le véhicule et doit rester lisible.',
    'Rectangle blanc avec des lettres et des chiffres.', [420, 1034, 360, 142], 0.2),
  part('rear_fog', 'le feu de brouillard arrière', 'Il rend la voiture visible dans un brouillard épais ou sous la neige.',
    'Lampe rouge à gauche dans le bas du pare-chocs.', [108, 1008, 162, 146], 0.4),
  part('reversing_light', 'le feu de recul', 'Il s’allume en marche arrière et éclaire derrière la voiture.',
    'Lampe blanche à droite dans le bas du pare-chocs.', [930, 1008, 162, 146], 0.4),
  part('reflector', 'le catadioptre', 'Il renvoie la lumière des phares, même moteur éteint.',
    'Petite plaque rouge à facettes dans le pare-chocs.', [274, 1056, 142, 140], 0.3, [784, 1056, 142, 140]),
];

export function draw() {
  const k = createCtx();
  const { lg, rg, path, line, solid, soft, shadow, inner, grain, text, clipped } = k;
  let s = backdrop(k);
  s += tyres(k);
  s += paintBase(k);

  // ---- roof, spoiler and rear window ----
  s += clipped(BODY, path('M200 357H1000V420H200Z', lg(260, 357, 900, 420, [[0, '#c8473b'], [0.45, '#8e201b'], [1, '#4d0e0d']])));
  const seal = sym([600, 420], [[470, 420, 370, 422, 306, 432], [272, 500, 236, 590, 214, 668], [320, 688, 460, 694, 600, 694]]);
  s += path(seal, '#06070a');
  const glass = sym([600, 434], [[470, 434, 380, 436, 318, 444], [288, 508, 256, 586, 234, 658], [330, 676, 470, 680, 600, 680]]);
  s += path(glass, lg(0, 430, 0, 680, [[0, '#0b1019'], [0.6, '#152032'], [1, '#1f2a40']]));
  let inside = '';
  for (const x of [430, 770]) inside += soft(rrect(x - 44, 510, 88, 66, 28), '#000', 3, 0.55) + soft(`M${x - 130} 700C${x - 126} 600 ${x - 80} 586 ${x} 586C${x + 80} 586 ${x + 126} 600 ${x + 130} 700Z`, '#000', 4, 0.5);
  for (let y = 476; y < 640; y += 24) inside += line(`M300 ${y}C450 ${y - 7} 750 ${y - 7} 900 ${y}`, '#c98a62', 1.1, { o: 0.2 });
  inside += soft('M300 690L500 430H640L440 690Z', lg(320, 660, 620, 440, [[0, '#9fb9e4', 0.02], [1, '#9fb9e4', 0.15]]), 8);
  inside += soft('M470 690L690 430H722L502 690Z', '#9fb9e4', 3, 0.05);
  s += clipped(glass, inside) + inner(glass, '#000', 0, 8, 6, 0.65);
  s += line('M321 449C290 510 262 584 239 654', '#8ea0c0', 1.5, { o: 0.55 });
  // roof spoiler
  const spoiler = 'M300 396C420 386 780 386 900 396L918 426C780 418 420 418 282 426Z';
  s += shadow(spoiler, 0, 12, 8, 0.7);
  s += solid(spoiler, lg(300, 388, 700, 428, [[0, '#b8382f'], [0.5, '#7d1b16'], [1, '#430b0a']]), { depth: 8, hi: 0.3, hiColor: '#ffd9d2' });
  s += line('M286 427C420 419 780 419 914 427', '#08090b', 5);
  s += line('M305 394C420 385 780 385 895 394', lg(300, 0, 900, 0, [[0, '#ffe3de', 0.9], [1, '#ffb3a8', 0.2]]), 2);
  // antenna
  s += shadow('M598 357L604 330H612L612 357Z', 3, 4, 3) + path('M586 362C592 340 604 326 622 320L628 324C618 336 614 350 614 362Z', lg(590, 320, 626, 362, [[0, '#596274'], [1, '#111318']]));

  // ---- tailgate ----
  const gate = 'M214 700C330 718 470 724 600 724C730 724 870 718 986 700C1030 760 1040 850 1012 920C960 990 880 1000 820 1002H380C320 1000 240 990 188 920C160 850 170 760 214 700Z';
  s += line(gate, '#190303', 5);
  s += line(gate, '#ff9a8c', 1.2, { o: 0.25 });
  let p = soft('M200 712C330 732 470 736 600 736C730 736 870 732 1000 712L1010 736C870 758 730 762 600 762C470 762 330 758 190 736Z', '#ffcabf', 7, 0.26);
  p += soft('M180 900C340 940 860 940 1020 900L1010 1000H190Z', '#1c0303', 20, 0.55);
  p += soft('M900 720C1000 780 1040 880 990 990L920 990C960 900 950 800 900 720Z', '#1c0303', 16, 0.55);
  s += clipped(gate, p);
  // handle above the plate lamps
  s += solid(rrect(540, 846, 120, 26, 13), '#101216', { depth: 7, hi: 0.3, cast: [0, 5, 4, 0.6] }) + line('M550 870C580 874 620 874 650 870', '#aab4c8', 1.6, { o: 0.6 });
  s += line('M504 790C560 796 640 796 696 790', '#1d0303', 2.4, { o: 0.6 }) + line('M504 793C560 799 640 799 696 793', '#f09a8e', 1.1, { o: 0.45 });

  // ---- tail lamps ----
  for (const side of [-1, 1]) {
    const m = (d) => (side < 0 ? d : mirrorX(d));
    const X = (x) => (side < 0 ? x : 1200 - x);
    const lit = side < 0 ? 1 : 0.65;
    const unit = m('M66 748C110 740 220 750 330 756C420 760 480 762 494 768C498 796 494 838 480 858C420 870 270 872 160 866C110 862 80 846 72 820C66 798 62 766 66 748Z');
    s += shadow(unit, 0, 8, 8, 0.55);
    s += line(unit, '#130202', 7);
    s += path(unit, lg(0, 745, 0, 872, [[0, '#7a1210'], [0.45, '#2c0405'], [1, '#5c0b0c']]));
    let lamp = '';
    // indicator: amber
    const amber = m('M50 730L216 740L206 885L50 885Z');
    lamp += path(amber, lg(X(70), 750, X(200), 870, [[0, '#f29b1d'], [0.55, '#c96c00'], [1, '#653000']]));
    for (let x = 84; x < 214; x += 13) lamp += line(m(`M${x} 745L${x - 6} 870`), '#5a2a00', 2, { o: 0.45 }) + line(m(`M${x + 3} 745L${x - 3} 870`), '#ffe3a8', 1.2, { o: 0.55 });
    lamp += soft(ellipse(X(146), 800, 50, 26), '#ffe2a8', 10, 0.45);
    // brake: a broad red block with its own lenses
    const stop = m('M226 764C270 766 316 768 350 770L344 850C310 852 268 852 222 850Z');
    lamp += soft(stop, '#ff2a1f', 10, 0.65) + path(stop, lg(0, 764, 0, 852, [[0, '#ff6b5c'], [0.45, '#e8190f'], [1, '#8d0b08']]));
    for (const y of [786, 808, 830]) lamp += line(m(`M224 ${y}L346 ${y + 4}`), '#5c0505', 3, { o: 0.6 }) + line(m(`M224 ${y + 3}L346 ${y + 7}`), '#ffb1a8', 1.2, { o: 0.5 });
    lamp += soft(ellipse(X(285), 806, 36, 18), '#ffb0a6', 9, 0.4);
    // position: a thin red signature on dark glass
    const glassIn = m('M356 764L496 768L486 862L352 864Z');
    lamp += path(glassIn, lg(0, 764, 0, 866, [[0, '#3c0708'], [0.5, '#140203'], [1, '#2e0506']]));
    const sig = m('M366 788L460 790Q478 792 474 810L470 826Q466 840 450 840L396 842');
    lamp += line(sig, '#ff2a1f', 22, { o: 0.45, blur: 7 });
    lamp += line(sig, '#ff453a', 9) + line(sig, '#ffc2bb', 3);
    for (const x of [214, 354]) lamp += line(m(`M${x + 4} 750L${x - 4} 872`), '#090102', 6) + line(m(`M${x + 9} 752L${x + 1} 870`), '#ffb1a8', 1.4, { o: 0.45 });
    lamp += path(m('M50 742L360 766L270 780L60 768Z'), '#fff', 'opacity=".07"');
    lamp += soft(m('M150 740L196 742L130 880L96 878Z'), '#fff', 3, 0.1) + soft(m('M420 748L440 750L394 878L378 877Z'), '#fff', 2, 0.08);
    s += clipped(unit, lamp) + inner(unit, '#000', 0, 8, 5, 0.4);
    s += line(m('M68 749C112 742 220 751 330 757C420 761 478 763 492 769'), '#ffe4e0', 2, { o: 0.8 * lit });
    s += line(m('M162 865C270 871 420 869 478 857'), '#d9a29d', 1.3, { o: 0.55 });
  }

  // ---- bumper ----
  const bumper = 'M46 940C110 978 240 1004 380 1010H820C960 1004 1090 978 1154 940C1162 1010 1160 1070 1152 1130C1148 1176 1130 1194 1082 1196C920 1204 750 1206 600 1206C450 1206 280 1204 118 1196C70 1194 52 1176 48 1130C40 1070 38 1010 46 940Z';
  s += shadow(bumper, 0, -5, 6, 0.5);
  let bp = path('M0 930H1200V1215H0Z', lg(0, 940, 0, 1200, [[0, '#94231e'], [0.3, '#781815'], [0.7, '#520e0d'], [1, '#2f0707']]));
  bp += soft('M46 950C120 990 260 1012 380 1016H600V1034H360C240 1030 100 1006 46 980Z', '#ffcabf', 6, 0.3);
  bp += soft('M1000 970C1100 990 1160 1060 1150 1200L1070 1210C1100 1100 1080 1020 1000 970Z', '#180202', 20, 0.65);
  bp += line('M60 960C48 1030 50 1090 66 1150', '#ffb4a8', 8, { o: 0.4, blur: 5 });
  s += clipped(bumper, bp);
  s += line('M46 940C110 978 240 1004 380 1010H820C960 1004 1090 978 1154 940', '#150202', 4);
  // black lower shield
  const skirt = 'M70 1160C200 1186 330 1178 420 1170H780C870 1178 1000 1186 1130 1160C1120 1196 1100 1214 1040 1218C880 1226 720 1228 600 1228C480 1228 320 1226 160 1218C100 1214 80 1196 70 1160Z';
  s += solid(skirt, lg(0, 1165, 0, 1228, [[0, '#2a2f38'], [0.3, '#15171c'], [1, '#08090b']]), { depth: 8, hi: 0.25, grain: 0.6 });
  s += line('M424 1171H776', '#aab4c8', 1.4, { o: 0.5 });

  // plate recess
  const recess = 'M398 1028H802L786 1146C770 1154 430 1154 414 1146Z';
  s += path(recess, lg(0, 1028, 0, 1150, [[0, '#2a0606'], [1, '#5a100e']]), 'opacity=".85"') + inner(recess, '#000', 0, 14, 9, 0.6);
  s += line('M414 1147C430 1155 770 1155 786 1147', '#f09a8e', 1.6, { o: 0.45 });
  s += plate(k, 430, 1058);
  // plate lamps in their moulding
  const bar = 'M446 950C500 946 700 946 754 950C766 962 762 988 748 996C700 1000 500 1000 452 996C438 988 434 962 446 950Z';
  s += shadow(bar, 0, 8, 7, 0.75);
  s += solid(bar, lg(0, 948, 0, 1000, [[0, '#39404d'], [0.5, '#15181e'], [1, '#08090b']]), { depth: 8, hi: 0.35, rim: 0.5 });
  for (const x of [512, 688]) {
    s += soft(`M${x - 34} 990L${x + 34} 990L${x + 66} 1062L${x - 66} 1062Z`, '#eaf2ff', 18, 0.17);
    s += soft(rrect(x - 30, 978, 60, 18, 8), '#cfe0ff', 8, 0.8);
    s += path(rrect(x - 40, 968, 80, 30, 11), '#07080b') + path(rrect(x - 33, 974, 66, 19, 7), lg(0, 974, 0, 993, [[0, '#dbe8ff'], [1, '#ffffff']]));
    for (let i = -18; i <= 18; i += 9) s += line(`M${x + i} 977V990`, '#8fa6cf', 1.2, { o: 0.7 });
  }

  // fog lamp (left) and reversing light (right)
  const pocket = (cx) => `M${cx - 68} 1050C${cx - 30} 1042 ${cx + 30} 1042 ${cx + 68} 1050C${cx + 72} 1080 ${cx + 66} 1108 ${cx + 56} 1116C${cx + 20} 1122 ${cx - 20} 1122 ${cx - 56} 1116C${cx - 66} 1108 ${cx - 72} 1080 ${cx - 68} 1050Z`;
  for (const [cx, kind] of [[190, 'fog'], [1010, 'rev']]) {
    const o = pocket(cx);
    s += line(o, '#140202', 6);
    s += solid(o, lg(0, 1042, 0, 1122, [[0, '#08090b'], [1, '#2a303b']]), { depth: 7, hi: 0.15, grain: 0.5 });
    const lens = rrect(cx - 52, 1058, 104, 48, 18);
    if (kind === 'fog') {
      s += soft(lens, '#ff2a1f', 14, 0.75);
      s += path(lens, lg(0, 1058, 0, 1106, [[0, '#ff5a4c'], [0.45, '#d8140c'], [1, '#7c0806']]));
      let r = '';
      for (let x = cx - 48; x < cx + 52; x += 8) r += line(`M${x} 1056V1108`, '#ffb9b0', 1.4, { o: 0.4 }) + line(`M${x + 3} 1056V1108`, '#4a0303', 1.8, { o: 0.45 });
      s += clipped(lens, r + soft(ellipse(cx, 1080, 24, 13), '#ffe0da', 6, 0.8));
    } else {
      s += soft(lens, '#eaf2ff', 14, 0.55);
      s += path(lens, lg(0, 1058, 0, 1106, [[0, '#ffffff'], [0.5, '#c9d6ea'], [1, '#7c8aa3']]));
      let r = '';
      for (let x = cx - 48; x < cx + 52; x += 8) r += line(`M${x} 1056V1108`, '#fff', 1.6, { o: 0.8 }) + line(`M${x + 3} 1056V1108`, '#56657f', 1.4, { o: 0.5 });
      s += clipped(lens, r + soft(ellipse(cx, 1080, 20, 12), '#fff', 5, 0.95));
    }
    s += inner(lens, '#000', 0, 4, 3, 0.4) + line(`M${cx - 40} 1066H${cx + 22}`, '#fff', 2.4, { o: 0.7 });
  }
  // reflectors: faceted red, never lit
  for (const cx of [345, 855]) {
    const r = rrect(cx - 46, 1112, 92, 30, 6);
    s += path(rrect(cx - 52, 1107, 104, 40, 9), '#0a0405') + line(rrect(cx - 52, 1107, 104, 40, 9), '#c9807a', 1, { o: 0.5 });
    s += path(r, '#8f0f0c');
    let fac = '';
    for (let x = cx - 52; x < cx + 50; x += 12) {
      for (let y = 1112; y < 1142; y += 10) {
        const o = x + ((y / 10) % 2) * 6;
        fac += path(`M${o} ${y + 5}L${o + 6} ${y}L${o + 12} ${y + 5}Z`, '#e8463b') + path(`M${o} ${y + 5}L${o + 6} ${y + 10}L${o + 12} ${y + 5}Z`, '#5a0605');
      }
    }
    s += clipped(r, fac + path(`M${cx - 46} 1112H${cx - 6}L${cx - 30} 1142H${cx - 46}Z`, '#fff', 'opacity=".22"')) + line(r, '#ff9a90', 1.2, { o: 0.6 });
  }

  // rear wiper: motor spindle cap on the glass, one arm, one long blade with its frame
  {
    const blade = 'M446 642Q554 620 724 610';
    s += `<g transform="translate(6 11)">${line(blade, '#000', 18, { o: 0.6, blur: 4 })}</g>`;
    s += line(blade, '#030405', 19) + `<g transform="translate(-1 -4)">${line(blade, '#7e8aa3', 5.5)}</g>` + `<g transform="translate(-1.4 -5.8)">${line(blade, '#e8eefb', 1.5, { o: 0.75 })}</g>`;
    const arm = 'M606 690C606 662 596 640 574 626';
    s += line(arm, '#08090c', 17) + line(arm, '#222732', 12) + `<g transform="translate(-2.5 -1.5)">${line(arm, '#8b96ac', 2.4, { o: 0.8 })}</g>`;
    s += solid(rrect(544, 612, 62, 24, 8), '#1d212a', { depth: 6, hi: 0.4, rim: 0.5, cast: [3, 6, 4, 0.6] });
    const boss = 'M578 700C578 680 590 670 606 670C622 670 634 680 634 700C620 706 592 706 578 700Z';
    s += shadow(boss, 3, 6, 4, 0.7) + solid(boss, lg(580, 672, 632, 706, [[0, '#525b6c'], [0.45, '#1d212a'], [1, '#08090b']]), { depth: 7, hi: 0.35, rim: 0.6 });
  }

  s += mirrors(k, true);
  s += edges(k);
  for (const d of both('M80 1320H230')) s += line(d, '#ff6b5c', 6, { o: 0.14, blur: 8 });
  s += soft(ellipse(600, 1322, 420, 14), '#7d2420', 17, 0.35);
  s += grain(BODY, 0.14, 0.8);

  return k.document(s, { top: 60, bottom: 40, left: 8, right: 8 });
}
