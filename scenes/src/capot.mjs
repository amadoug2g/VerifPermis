// Engine bay seen from above the front bumper (transverse four cylinder, left hand drive).
import { createCtx, circle, ellipse, rrect, mirrorX, symbol, polar, f } from './kit.mjs';

const zone = (x, y, w, h) => [+(x / 1200).toFixed(4), +(y / 1500).toFixed(4), +(w / 1200).toFixed(4), +(h / 1500).toFixed(4)];
const part = (id, name, role, look, frame, corner, mir) => ({
  id, scene: 'capot', name, role, look, frame: zone(...frame), corner, ...(mir ? { mirrors: zone(...mir) } : {}),
});

export const parts = [
  part('coolant', 'le bocal de liquide de refroidissement', 'Il permet de vérifier le niveau du liquide qui refroidit le moteur.',
    'Vase translucide avec un liquide rose et un bouchon noir, au fond à gauche.', [112, 262, 276, 298], 0.3),
  part('brake_fluid', 'le bocal de liquide de frein', 'Il permet de vérifier le niveau du liquide de frein.',
    'Petit réservoir clair à bouchon jaune, au fond à droite.', [800, 252, 264, 270], 0.3),
  part('battery', 'la batterie', 'Elle alimente le démarreur et les équipements électriques.',
    'Bloc rectangulaire avec deux bornes, à droite.', [772, 560, 318, 318], 0.2),
  part('oil_fill', "le bouchon de remplissage d'huile", "Il sert à ajouter de l'huile dans le moteur.",
    'Bouchon rond marqué d’un symbole, sur le dessus du moteur.', [486, 470, 228, 214], 1),
  part('air_filter', 'le filtre à air', "Il retient les poussières de l'air aspiré par le moteur.",
    'Grand boîtier noir nervuré avec un gros conduit, à gauche.', [112, 592, 290, 262], 0.2),
  part('oil_dipstick', "la jauge d'huile", "Elle permet de contrôler le niveau d'huile du moteur.",
    'Petite poignée jaune en boucle, devant le moteur.', [580, 826, 204, 206], 0.5),
  part('washer_fill', 'le remplissage du lave-glace', 'Il sert à ajouter le liquide qui nettoie le pare-brise.',
    'Bouchon bleu au bout d’un col, à l’avant à gauche.', [128, 872, 224, 208], 0.6),
  part('front_bulb', 'le bloc de l’ampoule avant', "Il donne accès à l'ampoule du feu avant pour la remplacer.",
    'Arrière d’un phare avec un couvercle rond et son câble, au coin avant.', [852, 1088, 250, 222], 0.5, [98, 1088, 250, 222]),
  part('bonnet_latch', 'le crochet du capot', 'Il retient le capot fermé et se déverrouille à la main avant de l’ouvrir.',
    'Serrure en métal au milieu de la traverse avant.', [470, 1108, 260, 208], 0.3),
];

export function draw() {
  const k = createCtx();
  const { lg, rg, path, line, solid, soft, shadow, inner, grain, text, clipped } = k;
  let s = '';

  const black = (x, y, x2, y2, top = '#383f4c') => lg(x, y, x2, y2, [[0, top], [0.45, '#20242c'], [1, '#0e1014']]);
  const paint = (x, y, x2, y2) => lg(x, y, x2, y2, [[0, '#a8302a'], [0.45, '#7a1916'], [1, '#320808']]);
  const metal = (x, y, x2, y2) => lg(x, y, x2, y2, [[0, '#dfe5f0'], [0.3, '#8c96a9'], [0.65, '#4b5364'], [1, '#2a2f3a']]);
  // a rubber hose: dark body, soft sheen
  const hose = (d, w, clamps = []) => {
    let o = `<g transform="translate(8 16)">${line(d, '#000', w, { o: 0.65, blur: 7 })}</g>`;
    o += line(d, '#08090b', w, { cap: 'butt' }) + line(d, '#1c2028', w * 0.72, { cap: 'butt' });
    o += `<g transform="translate(${-w * 0.14} ${-w * 0.18})">${line(d, '#4a5262', w * 0.22, { blur: 2.5, cap: 'butt' })}</g>`;
    for (const [x, y, a] of clamps) {
      o += `<g transform="rotate(${a} ${x} ${y})">${path(rrect(x - 8, y - w / 2 - 3, 16, w + 6, 4), metal(x, y - w / 2, x, y + w / 2))}${line(`M${x} ${y - w / 2}V${y + w / 2}`, '#1d2028', 1.5)}</g>`;
    }
    return o;
  };
  const bolt = (x, y, r = 11) =>
    shadow(circle(x, y, r), 2, 4, 3) + path(circle(x, y, r), metal(x - r, y - r, x + r, y + r)) +
    path(circle(x, y, r * 0.55), '#2d333f') + line(`M${x - r * 0.35} ${y}H${x + r * 0.35}`, '#aab4c8', 2);

  // ---- the well ----
  s += path('M0 0H1200V1500H0Z', '#08090b');
  s += path('M0 200H1200V1300H0Z', rg(520, 620, 700, [[0, '#14171d'], [1, '#06070a']]));
  s += grain('M0 0H1200V1500H0Z', 0.5, 0.35);

  // ---- firewall, cowl and the foot of the windscreen ----
  s += path('M0 0H1200V150C900 118 300 118 0 150Z', lg(0, 0, 0, 160, [[0, '#0E1013'], [1, '#1d2838']]));
  s += line('M60 148C330 116 870 116 1140 148', '#8ea0c0', 2, { o: 0.45 });
  const cowl = 'M40 156C330 124 870 124 1160 156L1150 244C880 222 320 222 50 244Z';
  s += shadow(cowl, 0, 18, 14, 0.8) + solid(cowl, black(100, 130, 300, 250), { depth: 10, hi: 0.3, grain: 0.7 });
  for (let x = 420; x <= 780; x += 24) s += line(`M${x} 160L${x - 6} 206`, '#050607', 9) + line(`M${x + 7} 162L${x + 1} 206`, '#596273', 1.4, { o: 0.6 });
  // wiper linkage and wiring along the bulkhead
  s += hose('M250 252C420 300 520 250 640 276C720 294 760 330 820 320', 18);
  s += hose('M300 250C380 360 500 330 540 420', 30, [[336, 292, 52]]);
  // strut towers
  for (const [x, y] of [[190, 360], [1010, 380]]) {
    s += shadow(circle(x, y, 150), 6, 18, 18, 0.7);
    s += solid(circle(x, y, 150), paint(x - 130, y - 130, x + 130, y + 140), { depth: 26, hi: 0.2, lo: 0.7, hiColor: '#ffd9d2' });
    s += line(circle(x, y, 118), '#1b0303', 5, { o: 0.6 }) + line(circle(x, y + 3, 118), '#ff9a8c', 1.3, { o: 0.3 });
  }

  // ---- engine block and cover ----
  const block = 'M392 420C500 396 700 396 790 420L772 900C740 960 680 976 610 978H440C412 960 398 920 396 880Z';
  s += shadow(block, 8, 26, 22, 0.85);
  s += solid(block, lg(392, 420, 790, 980, [[0, '#767f91'], [0.4, '#434a57'], [1, '#1c1f26']]), { depth: 20, grain: 0.9 });
  for (const [x, y] of [[416, 450], [760, 450], [420, 900], [742, 880]]) s += bolt(x, y, 13);
  const cover = 'M438 440C520 424 660 424 744 440Q766 446 764 474L748 800Q746 826 720 832C640 846 540 846 466 832Q440 826 438 800L424 474Q420 446 438 440Z';
  s += shadow(cover, 5, 16, 12, 0.75);
  s += solid(cover, black(430, 430, 760, 850, '#424a59'), { depth: 20, hi: 0.35, grain: 0.6, rim: 0.5 });
  for (const y of [712, 742, 772, 802]) s += line(`M466 ${y}C540 ${y + 8} 650 ${y + 8} 722 ${y}`, '#050608', 9) + line(`M466 ${y + 7}C540 ${y + 15} 650 ${y + 15} 722 ${y + 7}`, '#7d889d', 1.4, { o: 0.45 });
  s += text(594, 694, '1.2', 30, '#8b95a8', { weight: 700, spacing: 3 });

  // ---- intake runners, accessory belt, gearbox, fuse box, looms ----
  for (const [i, y] of [[0, 470], [1, 540], [2, 610], [3, 680]]) {
    s += hose(`M430 ${y + 30}C396 ${y + 24} 376 ${y} 392 ${y - 24}`, 34);
  }
  {
    s += line('M404 862L392 968L462 992L476 900Z', '#06070a', 20);
    for (const [x, y, r] of [[428, 880, 38], [420, 966, 30], [476, 962, 22]]) {
      s += shadow(circle(x, y, r), 4, 10, 7) + path(circle(x, y, r), metal(x - r, y - r, x + r, y + r));
      s += path(circle(x, y, r * 0.72), '#171a20') + line(circle(x, y, r * 0.5), '#7d889d', 2, { o: 0.6 }) + bolt(x, y, r * 0.26);
    }
    const gear = 'M780 884C820 866 866 884 872 930C876 974 842 1000 800 998C768 996 752 970 754 940Z';
    s += shadow(gear, 6, 16, 12, 0.8) + solid(gear, metal(754, 870, 880, 1000), { depth: 18, grain: 0.8, lo: 0.75 });
    for (const [x, y] of [[782, 896], [852, 910], [846, 976], [784, 982]]) s += bolt(x, y, 9);
    s += line(circle(812, 940, 30), '#1d2028', 5, { o: 0.7 });
    const fuse = 'M900 894H1062Q1076 894 1074 908L1066 1036Q1064 1048 1050 1048H904Q892 1048 892 1036L888 908Q886 894 900 894Z';
    s += shadow(fuse, 8, 16, 12, 0.8) + solid(fuse, black(890, 894, 1070, 1050, '#353c4a'), { depth: 14, hi: 0.35, grain: 0.6, rim: 0.4 });
    for (let i = 0; i < 5; i++) s += line(`M${914 + i * 8} ${920 + i * 24}H${1046 - i * 2}`, '#07080a', 5) + line(`M${914 + i * 8} ${925 + i * 24}H${1046 - i * 2}`, '#697389', 1.2, { o: 0.45 });
  }
  for (const x of [916, 1026]) s += solid(rrect(x, 884, 30, 24, 7), black(x, 884, x + 30, 910, '#596273'), { depth: 4, hi: 0.45, cast: [2, 5, 4, 0.7] });
  s += path(rrect(952, 1010, 44, 24, 5), '#07080a') + line('M958 1022H966Q970 1014 974 1022T982 1022H990', '#aab4c8', 2.4);
  s += hose('M760 440C800 500 752 620 772 720C790 800 770 840 800 880', 16);
  s += hose('M520 260C530 330 640 330 700 420', 22, [[534, 300, 58]]);
  s += hose('M1096 480C1020 530 900 520 790 570', 14) + hose('M960 866C960 880 950 884 944 896', 20);

  // ---- air filter box and its duct ----
  s += hose('M236 650C250 560 330 520 440 548', 72, [[262, 596, -56], [398, 540, 12]]);
  {
    const box = 'M136 628Q136 610 158 608L364 618Q386 620 388 644L380 816Q378 838 354 840L160 830Q138 828 136 806Z';
    s += shadow(box, 10, 24, 18, 0.85);
    s += solid(box, black(130, 605, 390, 850, '#414856'), { depth: 18, hi: 0.35, grain: 0.7, rim: 0.45 });
    const lid = 'M168 650Q170 636 186 636L338 644Q354 646 354 662L348 788Q346 802 332 802L184 794Q168 792 168 778Z';
    s += shadow(lid, 3, 8, 6, 0.6) + solid(lid, black(170, 640, 350, 810, '#4d5566'), { depth: 14, hi: 0.4, rim: 0.6, grain: 0.5 });
    for (const y of [672, 696, 720]) s += line(`M194 ${y}L326 ${y + 6}`, '#06070a', 8) + line(`M194 ${y + 6}L326 ${y + 12}`, '#7c879d', 1.4, { o: 0.5 });
    s += path(rrect(226, 744, 70, 30, 6), '#14171d') + text(261, 765, 'AIR', 18, '#8b95a8', { weight: 700, spacing: 2 });
    for (const [x, y] of [[148, 660], [148, 778], [374, 668], [368, 786]]) s += solid(rrect(x - 10, y - 18, 20, 36, 6), metal(x - 10, y - 18, x + 10, y + 18), { depth: 4, hi: 0.4, cast: [2, 5, 4, 0.7] });
  }

  // ---- coolant expansion tank ----
  {
    s += hose('M250 500C300 560 400 500 420 620', 26, [[266, 517, 40]]);
    const tank = 'M150 362C160 338 200 330 250 330C304 330 344 342 350 370C362 420 358 480 340 512C300 530 200 530 164 512C142 480 138 420 150 362Z';
    s += shadow(tank, 9, 22, 16, 0.8);
    s += path(tank, lg(150, 330, 350, 530, [[0, '#e8eef8'], [0.4, '#aeb8ca'], [1, '#5b6579']]), 'opacity=".92"');
    s += clipped(tank, path('M120 438C180 428 240 446 300 436C330 432 350 436 370 438V540H120Z', lg(0, 430, 0, 530, [[0, '#ff6f91'], [1, '#a01a48']])) +
      line('M130 438C180 428 240 446 300 436C330 432 350 436 370 438', '#ffd0da', 2.4));
    s += inner(tank, '#000', 8, 14, 10, 0.45) + inner(tank, '#fff', -5, -6, 4, 0.5);
    s += line('M166 368C158 420 160 470 176 500', '#fff', 7, { o: 0.45, blur: 2 });
    for (const [y, t] of [[412, 'MAX'], [480, 'MIN']]) s += line(`M286 ${y}H344`, '#14171d', 3.5) + text(262, y + 8, t, 22, '#14171d', { weight: 800 });
    // cap
    s += path(ellipse(232, 334, 58, 22), '#2a2f39');
    s += shadow(ellipse(232, 322, 54, 40), 4, 10, 7, 0.7);
    s += solid(ellipse(232, 318, 54, 42), black(180, 280, 290, 360, '#596273'), { depth: 10, hi: 0.5, rim: 0.7 });
    for (let a = 0; a < 360; a += 20) s += line(`M${f(232 + 40 * Math.cos((a * Math.PI) / 180))} ${f(318 + 30 * Math.sin((a * Math.PI) / 180))}L${f(232 + 53 * Math.cos((a * Math.PI) / 180))} ${f(318 + 40 * Math.sin((a * Math.PI) / 180))}`, '#06070a', 5, { o: 0.8 });
    s += path(ellipse(232, 316, 36, 27), '#f2c11d') + line('M232 297L252 330H212Z', '#14171d', 4) + line('M232 309V318M232 324v1', '#14171d', 4.5);
  }

  // ---- brake servo, master cylinder and fluid reservoir ----
  {
    const servo = circle(932, 452, 86);
    s += shadow(servo, 8, 20, 16, 0.8) + solid(servo, black(850, 370, 1010, 540, '#464e5e'), { depth: 16, hi: 0.3, rim: 0.4 });
    s += line(circle(932, 452, 62), '#06070a', 4) + line(circle(932, 455, 62), '#7d889d', 1.2, { o: 0.4 });
    const cyl = rrect(866, 380, 134, 52, 20);
    s += shadow(cyl, 4, 9, 7) + solid(cyl, metal(866, 380, 940, 440), { depth: 10, hi: 0.4 });
    s += hose('M870 420C820 460 830 520 770 540', 11) + hose('M884 430C850 480 870 540 800 580', 11);
    const res = 'M864 330Q866 314 886 312H978Q998 314 1000 332L994 392Q992 406 976 408H886Q872 406 870 392Z';
    s += shadow(res, 5, 12, 9, 0.75);
    s += path(res, lg(864, 312, 1000, 408, [[0, '#fbf6e4'], [0.5, '#d8cfae'], [1, '#8d8566']]), 'opacity=".95"');
    s += clipped(res, path('M850 362H1020V420H850Z', '#d99a1e', 'opacity=".72"') + line('M850 362H1020', '#fff0c0', 2.4));
    s += inner(res, '#000', 6, 10, 7, 0.4) + inner(res, '#fff', -3, -4, 3, 0.6);
    for (const [y, t] of [[344, 'MAX'], [390, 'MIN']]) s += line(`M878 ${y}H910`, '#14171d', 3) + text(938, y + 7, t, 19, '#14171d', { weight: 800 });
    s += shadow(ellipse(932, 304, 50, 33), 3, 8, 6, 0.7);
    s += solid(ellipse(932, 300, 50, 34), lg(882, 266, 982, 334, [[0, '#ffe476'], [0.5, '#f2b90f'], [1, '#8f6600']]), { depth: 9, hi: 0.5, rim: 0.7 });
    s += `<g transform="translate(932 298) scale(1 .76)" fill="none" stroke="#14171d" stroke-width="4" stroke-linecap="round"><circle r="17"/><path d="M0 -9V2M0 9v.5M-21 -19C-31 -8 -31 8 -21 19M21 -19C31 -8 31 8 21 19"/></g>`;
  }

  // ---- battery ----
  {
    const tray = 'M794 600H1070Q1084 600 1084 616L1074 850Q1072 864 1056 864H806Q790 864 790 848L782 616Q780 600 794 600Z';
    s += shadow(tray, 10, 24, 18, 0.85) + solid(tray, black(782, 600, 1080, 870, '#2c313c'), { depth: 12, grain: 0.5 });
    const top = rrect(802, 612, 262, 198, 14);
    s += solid(top, black(800, 610, 1060, 820, '#3d4554'), { depth: 12, hi: 0.4, rim: 0.6, grain: 0.35, cast: [0, 6, 6, 0.6] });
    s += line('M812 826H1056', '#06070a', 5);
    for (let i = 0; i < 6; i++) s += path(rrect(826 + i * 37, 730, 26, 26, 13), '#08090b') + line(circle(839 + i * 37, 743, 9), '#596273', 1.4, { o: 0.6 });
    const label = rrect(828, 768, 210, 36, 5);
    s += path(label, '#e8ebf1') + text(933, 794, '12 V  60 Ah', 24, '#14171d', { weight: 800 });
    // positive terminal under its red cover, negative bare
    s += hose('M852 660C830 590 770 610 752 540', 24);
    const cover = 'M820 636Q820 624 834 624H898Q912 626 910 642L904 692Q900 704 886 704H838Q824 702 823 690Z';
    s += shadow(cover, 4, 9, 7) + solid(cover, lg(820, 624, 910, 704, [[0, '#ff5a4c'], [0.5, '#c9140c'], [1, '#6e0705']]), { depth: 9, hi: 0.45, rim: 0.6 });
    s += line('M850 664H880M865 649V679', '#fff', 8);
    s += hose('M1010 660C1070 650 1090 600 1110 560', 22);
    s += path(rrect(980, 640, 56, 44, 10), metal(980, 640, 1036, 684));
    s += shadow(circle(996, 662, 22), 2, 4, 3) + path(circle(996, 662, 22), metal(974, 640, 1018, 684)) + line('M984 662H1008', '#14171d', 7);
  }

  // ---- oil filler cap on the cam cover ----
  {
    s += path(circle(600, 572, 84), '#07080a') + line(circle(600, 574, 84), '#8b96ac', 1.3, { o: 0.4 });
    s += shadow(circle(600, 570, 70), 5, 14, 9, 0.85);
    s += path(circle(600, 570, 72), lg(540, 510, 660, 636, [[0, '#737d90'], [0.45, '#2a2f39'], [1, '#090a0d']]));
    for (let a = 0; a < 360; a += 30) {
      const [x, y] = polar(600, 570, 72, a);
      s += path(circle(x, y, 9), '#0c0e12');
    }
    s += solid(circle(600, 566, 57), black(550, 515, 655, 625, '#596273'), { depth: 9, hi: 0.45, rim: 0.7 });
    s += `<g transform="translate(597 566) scale(.98)" fill="none" stroke="#ffc53d" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"><path d="M-24 -4H-2L6 4L40 -13L46 -7L16 24H-24Z M-24 3L-37 -9L-46 -1L-24 13 M-10 -4V-15 M-19 -15H-1"/><path d="M45 6C49 13 51 16 51 19A6 6 0 0 1 39 19C39 16 41 13 45 6Z" fill="#ffc53d" stroke="none"/></g>`;
  }

  // ---- exhaust heat shield and dipstick ----
  {
    s += hose('M760 900C720 940 700 960 700 1010', 30);
    s += line('M682 930C690 900 684 880 680 850', '#000', 20, { o: 0.6, blur: 5 });
    s += line('M682 960V900', '#08090b', 22) + line('M678 956V904', metal(670, 900, 690, 960), 8);
    s += path(rrect(662, 930, 40, 30, 8), black(662, 930, 702, 960, '#596273'));
    const loop = 'M682 848C650 850 632 872 634 894C636 920 660 926 682 926C704 926 728 920 730 894C732 872 714 850 682 848ZM682 870C698 871 707 882 706 892C705 903 694 905 682 905C670 905 659 903 658 892C657 882 666 871 682 870Z';
    s += `<g transform="translate(6 14)"><path d="${loop}" fill="#000" fill-rule="evenodd" opacity=".75" filter="${k.blur(7)}"/></g>`;
    s += path(loop, lg(634, 848, 730, 926, [[0, '#ffe77a'], [0.45, '#ffbf0f'], [1, '#a86c00']]), 'fill-rule="evenodd"');
    s += line(loop, '#fff3b8', 1.6, { o: 0.65 });
    s += line('M646 880C652 862 668 856 684 856', '#fff', 4, { o: 0.6, blur: 1 });
  }

  // ---- radiator, fan and lower hoses ----
  {
    const rad = 'M356 1020H844L836 1100H364Z';
    s += shadow(rad, 0, 12, 10, 0.8) + path(rad, '#07080a');
    let fins = '';
    for (let x = 360; x < 842; x += 9) fins += line(`M${x} 1052V1100`, '#3b424f', 2.4, { o: 0.8 });
    s += clipped(rad, fins);
    s += solid('M356 1016H844L842 1052H358Z', black(356, 1016, 500, 1060, '#424a59'), { depth: 9, hi: 0.35 });
    s += shadow(circle(790, 1034, 20), 3, 6, 4, 0.8) + solid(circle(790, 1034, 20), metal(770, 1014, 810, 1054), { depth: 5, hi: 0.4 }) + line('M778 1034H802', '#14171d', 4);
    s += hose('M452 1036C420 970 440 930 470 900', 46, [[436, 990, 76]]);
  }

  // ---- washer filler neck ----
  {
    const bottle = 'M118 996C150 982 300 990 340 1010C350 1040 342 1074 320 1086C250 1096 170 1094 128 1082C112 1056 108 1020 118 996Z';
    s += shadow(bottle, 6, 16, 12, 0.8) + path(bottle, lg(110, 985, 340, 1095, [[0, '#cfd9e8'], [0.4, '#7f8da6'], [1, '#2f3849']]), 'opacity=".88"');
    s += clipped(bottle, path('M100 1038C170 1030 260 1048 360 1034V1110H100Z', '#1f6fd0', 'opacity=".75"') + line('M100 1038C170 1030 260 1048 360 1034', '#bfe0ff', 2));
    s += inner(bottle, '#000', 6, 12, 8, 0.45) + inner(bottle, '#fff', -3, -4, 3, 0.45);
    const neck = 'M204 960L268 960L280 1036L192 1036Z';
    s += shadow(neck, 6, 16, 10, 0.8) + solid(neck, lg(198, 958, 274, 1020, [[0, '#dfe5f0'], [1, '#596273']]), { depth: 9 });
    s += shadow(circle(236, 952, 66), 6, 14, 10, 0.85);
    s += path(circle(236, 950, 68), lg(180, 890, 290, 1015, [[0, '#8ac6ff'], [0.4, '#1f7ae0'], [1, '#0a2f66']]));
    for (let a = 0; a < 360; a += 18) {
      const [x, y] = polar(236, 950, 68, a);
      s += path(circle(x, y, 5.5), '#0b2a57');
    }
    s += solid(circle(236, 946, 54), lg(190, 900, 285, 995, [[0, '#4ea6ff'], [0.5, '#1d6fd6'], [1, '#104894']]), { depth: 8, hi: 0.45, rim: 0.7 });
    s += symbol('washer', 236, 948, 82, '#fff', 7);
  }

  // ---- wings ----
  for (const side of [-1, 1]) {
    const m = (d) => (side < 0 ? d : mirrorX(d));
    const wing = m('M-20 150C40 150 76 160 88 200C104 420 96 800 92 1000C90 1150 110 1270 170 1340L-20 1400Z');
    s += shadow(wing, side < 0 ? 18 : -18, 6, 18, 0.8);
    s += solid(wing, side < 0 ? paint(0, 200, 130, 900) : lg(1070, 0, 1200, 0, [[0, '#5d1110'], [0.5, '#7c1a16'], [1, '#300707']]), { depth: 14, hi: 0.2, hiColor: '#ffd9d2' });
    s += line(m('M66 176C84 420 76 800 72 1000C70 1150 90 1260 148 1340'), '#ffc0b6', 2.2, { o: side < 0 ? 0.65 : 0.3 });
    s += line(m('M96 210C112 420 104 800 100 1000C98 1140 116 1250 172 1330'), '#06070a', 12);
    for (const y of [300, 620, 900]) s += bolt(side < 0 ? 40 : 1160, y, 10);
  }

  // ---- backs of the headlamps ----
  for (const side of [-1, 1]) {
    const m = (d) => (side < 0 ? d : mirrorX(d));
    const X = (x) => (side < 0 ? x : 1200 - x);
    const house = m('M122 1116C190 1096 300 1100 346 1122C356 1180 344 1250 318 1288C256 1306 176 1300 136 1276C114 1226 112 1166 122 1116Z');
    s += shadow(house, 6, 20, 14, 0.85);
    s += solid(house, lg(X(120), 1100, X(340), 1300, [[0, '#4b5466'], [0.4, '#272c36'], [1, '#12141a']]), { depth: 20, hi: 0.4, rim: 0.55, grain: 0.5 });
    const cx = X(222), cy = 1196;
    s += path(circle(cx, cy, 72), '#07080a');
    s += shadow(circle(cx, cy, 62), 3, 9, 7) + solid(circle(cx, cy, 62), black(cx - 55, cy - 55, cx + 55, cy + 55, '#6a7488'), { depth: 14, hi: 0.45, rim: 0.7 });
    for (const a of [30, 150, 270]) {
      const [x, y] = polar(cx, cy, 64, a);
      s += path(circle(x, y, 13), metal(x - 12, y - 12, x + 12, y + 12));
    }
    s += line(circle(cx, cy, 40), '#06070a', 4);
    s += `<g transform="translate(${cx} ${cy})" fill="none" stroke="#8b96ac" stroke-width="3.4" stroke-linecap="round"><path d="M-9 8C-20 -2 -16 -22 0 -22C16 -22 20 -2 9 8V15H-9Z M-7 22H7"/></g>`;
    // plug and wires
    s += hose(m('M290 1190C330 1190 360 1150 400 1120'), 13);
    s += solid(rrect(X(292) - 22, 1170, 44, 40, 8), black(X(270), 1170, X(315), 1210, '#8a94a8'), { depth: 6, hi: 0.4, cast: [3, 6, 5, 0.7] });
  }

  // ---- front crossmember and latch ----
  {
    const beam = 'M350 1140C460 1122 740 1122 850 1140L836 1228C740 1216 460 1216 364 1228Z';
    s += shadow(beam, 0, 18, 14, 0.85);
    s += solid(beam, paint(350, 1122, 560, 1250), { depth: 12, hi: 0.35, hiColor: '#ffd9d2' });
    for (const x of [392, 808]) s += bolt(x, 1176, 13);
    const plate = 'M520 1134H680L668 1262Q666 1276 650 1276H550Q534 1276 532 1262Z';
    s += shadow(plate, 6, 14, 10, 0.8) + solid(plate, metal(520, 1134, 690, 1290), { depth: 10, hi: 0.45, rim: 0.7, grain: 0.3 });
    s += path(rrect(556, 1146, 88, 36, 14), '#08090b');
    s += line('M566 1160C566 1196 570 1228 600 1228C630 1228 634 1196 634 1160', '#000', 24, { o: 0.45, blur: 4 });
    s += line('M566 1158C566 1194 570 1222 600 1222C630 1222 634 1194 634 1158', '#2a2f3a', 20) + line('M562 1158C562 1192 568 1218 598 1220', '#e3e9f4', 5, { o: 0.8 });
    for (const x of [548, 652]) s += bolt(x, 1252, 12);
    s += line('M600 1226L606 1254', '#20242d', 14);
    s += solid('M586 1248Q588 1238 600 1240L626 1246Q636 1250 632 1262L626 1276Q620 1284 608 1280L590 1270Q582 1264 586 1248Z', lg(586, 1240, 632, 1282, [[0, '#ffe77a'], [0.5, '#ffbf0f'], [1, '#a86c00']]), { depth: 6, hi: 0.5, cast: [3, 7, 5, 0.7] });
  }

  // ---- top of the bumper ----
  const lip = 'M40 1320C200 1352 400 1340 600 1340C800 1340 1000 1352 1160 1320C1180 1400 1160 1460 1100 1520H100C40 1460 20 1400 40 1320Z';
  s += shadow(lip, 0, -10, 14, 0.8);
  s += solid(lip, lg(0, 1320, 0, 1500, [[0, '#b0342c'], [0.25, '#841c18'], [1, '#3a0909']]), { depth: 12, hi: 0.35, hiColor: '#ffd9d2' });
  s += soft('M100 1350C300 1378 900 1378 1100 1350L1090 1372C900 1402 300 1402 110 1372Z', '#ffd0c8', 7, 0.28);

  s += `<g style="mix-blend-mode:screen">${path('M0 0H1200V1500H0Z', rg(100, 150, 1100, [[0, '#2a3a5c', 0.2], [1, '#2a3a5c', 0]]))}</g>`;
  return k.document(s, { top: 56, bottom: 40, left: 14, right: 14 });
}
