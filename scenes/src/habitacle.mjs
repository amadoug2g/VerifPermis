// Cabin seen from the rear bench: mirror, driver seat and belt, centre tray, open glovebox, door pocket, bench.
import { createCtx, circle, ellipse, rrect, polar, f } from './kit.mjs';

const zone = (x, y, w, h) => [+(x / 1200).toFixed(4), +(y / 1500).toFixed(4), +(w / 1200).toFixed(4), +(h / 1500).toFixed(4)];
const part = (id, name, role, look, frame, corner) => ({ id, scene: 'habitacle', name, role, look, frame: zone(...frame), corner });

export const parts = [
  part('mirror', 'le rétroviseur intérieur', 'Il permet de voir derrière la voiture à travers la lunette arrière.',
    'Miroir horizontal fixé en haut du pare-brise.', [444, 150, 312, 164], 0.4),
  part('headrest', "l'appui-tête", 'Il limite le mouvement de la nuque en cas de choc.',
    'Coussin sur deux tiges, au sommet du siège avant gauche.', [168, 462, 296, 232], 0.4),
  part('seatbelt', 'la ceinture de sécurité', 'Elle retient le corps en cas de choc.',
    'Sangle avec une languette en métal, contre le montant gauche.', [28, 704, 148, 332], 0.3),
  part('breathalyser', "l'éthylotest", "Il permet d'estimer son alcoolémie avant de conduire.",
    'Petit appareil avec un embout, dans le vide-poche central.', [488, 900, 224, 210], 0.4),
  part('documents', 'les documents du véhicule', 'Permis, certificat d’immatriculation et assurance sont présentés en cas de contrôle.',
    'Pochette avec des papiers, dans la boîte à gants ouverte.', [786, 692, 324, 214], 0.2),
  part('vest', 'le gilet de haute visibilité', 'On l’enfile avant de sortir du véhicule arrêté au bord de la route.',
    'Tissu jaune à bandes grises plié dans le rangement de la porte.', [870, 958, 290, 208], 0.3),
  part('isofix', 'les fixations Isofix', 'Elles accrochent solidement un siège pour enfant.',
    'Deux ancrages métalliques dans le pli de la banquette arrière.', [130, 1218, 390, 190], 0.3),
  part('triangle', 'le triangle de présignalisation', 'Placé en amont d’un véhicule en panne, il prévient les autres conducteurs.',
    'Long étui rouge posé sur la banquette.', [622, 1220, 500, 182], 0.2),
];

export function draw() {
  const k = createCtx();
  const { lg, rg, path, line, solid, soft, shadow, inner, grain, text, clipped } = k;
  let s = '';
  const dark = (x, y, x2, y2, top = '#383f4c') => lg(x, y, x2, y2, [[0, top], [0.5, '#20242c'], [1, '#0f1115']]);
  const metal = (x, y, x2, y2) => lg(x, y, x2, y2, [[0, '#eef2f9'], [0.3, '#98a2b5'], [0.65, '#4b5364'], [1, '#252a34']]);
  const stitch = (d, o = 0.55) => line(d, '#000', 3, { o: 0.6 }) + line(d, '#8b95a8', 1.6, { dash: '9 8', o, cap: 'butt' });

  // ---- night beyond the windscreen ----
  s += path('M0 0H1200V1500H0Z', '#0e1013');
  const screen = 'M120 150C380 108 820 108 1080 150L1180 610H20Z';
  s += path(screen, lg(0, 110, 0, 610, [[0, '#101725'], [0.55, '#243049'], [0.82, '#1a2233'], [1, '#0b0e15']]));
  let out = soft(ellipse(600, 470, 500, 36), '#6d84ad', 24, 0.3);
  out += path('M0 500C200 470 420 486 600 478C800 470 1000 488 1200 476V610H0Z', '#0a0d13');
  out += path('M470 610L578 480H622L730 610Z', '#141a27');
  out += line('M600 490V510M600 530V560M600 582V610', '#aab4c8', 5, { o: 0.45, cap: 'butt' });
  for (const [x, y, r, c] of [[300, 462, 3, '#ffd7a0'], [338, 466, 2, '#ffd7a0'], [858, 458, 3, '#dfe9ff'], [905, 464, 2, '#ff8a70'], [1020, 455, 2.4, '#ffd7a0'], [190, 458, 2.2, '#dfe9ff']]) {
    out += soft(circle(x, y, r * 4), c, 5, 0.45) + path(circle(x, y, r), c);
  }
  out += soft('M180 120L320 116L120 600H40Z', '#9fb9e4', 8, 0.06);
  s += clipped(screen, out);
  // roof lining and A pillars
  const roof = 'M-20 0H1220V170C900 96 300 96 -20 170Z';
  s += solid(roof, lg(0, 0, 0, 170, [[0, '#0E1013'], [1, '#2a303c']]), { depth: 12, hi: 0, grain: 0.8 });
  s += line('M120 148C380 106 820 106 1080 148', '#8b95a8', 2, { o: 0.45 });
  for (const d of ['M-20 100L130 146L28 620L-20 640Z', 'M1220 100L1070 146L1172 620L1220 640Z']) s += shadow(d, 0, 8, 10, 0.6) + solid(d, dark(0, 100, 200, 640), { depth: 14, hi: 0.25, grain: 0.7 });

  // ---- interior mirror ----
  s += line('M600 118L600 190', '#06070a', 22) + line('M596 122L596 188', '#596273', 4, { o: 0.7 });
  {
    const body = 'M470 188C520 176 680 176 730 188Q746 196 742 224L732 270Q726 290 704 292C650 298 550 298 496 292Q474 290 468 270L458 224Q454 196 470 188Z';
    s += shadow(body, 4, 16, 12, 0.75) + solid(body, dark(460, 180, 600, 300, '#525b6c'), { depth: 12, hi: 0.45, rim: 0.7 });
    const glass = 'M478 198C540 188 660 188 722 198Q732 204 728 222L720 264Q716 278 700 280C640 284 560 284 500 280Q484 278 480 264L472 222Q468 204 478 198Z';
    s += path(glass, lg(470, 190, 730, 280, [[0, '#7f95bd'], [0.35, '#33415e'], [1, '#141b2a']]), 'stroke="#07080a" stroke-width="4"');
    s += clipped(glass, path('M460 250C520 240 680 240 740 250V300H460Z', '#0c111c') + soft(ellipse(560, 250, 14, 5), '#dfe9ff', 3, 0.9) + soft(ellipse(640, 250, 14, 5), '#dfe9ff', 3, 0.9) +
      soft('M500 190H560L510 290H470Z', '#fff', 3, 0.18));
  }

  // ---- dashboard ----
  const dash = 'M-20 590C160 540 330 540 470 566C600 590 700 560 820 556C980 550 1100 560 1220 590V900H-20Z';
  s += shadow(dash, 0, -8, 10, 0.55) + solid(dash, lg(0, 545, 0, 900, [[0, '#3a4150'], [0.12, '#232832'], [1, '#14171c']]), { depth: 10, hi: 0.3, lo: 0, grain: 0.6 });
  s += line('M-20 660C200 636 420 640 560 656C700 668 900 640 1220 660', metal(0, 640, 1200, 680), 4);
  // the cluster hood and the steering wheel ahead of the driver seat
  s += solid('M110 610C130 540 330 540 356 610L350 640H118Z', dark(110, 545, 360, 640, '#475061'), { depth: 10, hi: 0.35, cast: [2, 8, 8, 0.7] });
  s += line('M148 608C170 572 296 572 322 608', '#409cff', 3, { o: 0.55 });
  {
    const wheel = ellipse(214, 776, 172, 160);
    s += line(wheel, '#07080a', 38) + line(wheel, '#2a303b', 24) + line('M58 726C80 656 150 622 214 620C270 620 322 642 354 684', '#8b95a8', 4, { o: 0.55, blur: 2 });
    s += line('M52 790L180 812M376 790L250 812', '#2a303b', 30);
  }

  // central screen and vents
  s += solid(rrect(520, 584, 200, 112, 14), '#0a0c11', { depth: 6, hi: 0.3, cast: [3, 8, 7, 0.7] });
  s += path(rrect(530, 594, 180, 92, 8), lg(530, 594, 710, 686, [[0, '#1b2842'], [1, '#0a101c']]));
  s += text(620, 650, '21:47', 30, '#aab8d8', { weight: 500 }) + line('M560 668H680', '#409cff', 2, { o: 0.6 });
  for (const x of [530, 626]) {
    s += path(rrect(x, 712, 86, 50, 14), '#06070a') + line(rrect(x, 712, 86, 50, 14), '#697389', 2, { o: 0.6 });
    for (const y of [726, 737, 748]) s += line(`M${x + 10} ${y}H${x + 76}`, '#394150', 4);
  }

  // ---- centre tunnel, gear lever and tray ----
  const tunnel = 'M512 780H716C730 920 760 1100 780 1240H440C468 1100 500 920 512 780Z';
  s += shadow(tunnel, 0, 10, 16, 0.8) + solid(tunnel, dark(450, 780, 760, 1240, '#333a47'), { depth: 18, hi: 0.25, grain: 0.6 });
  s += path(ellipse(610, 852, 54, 24), '#08090b') + line(ellipse(610, 852, 54, 24), '#697389', 2, { o: 0.6 });
  s += line('M610 852L606 806', '#14171d', 20) + line('M606 850L602 808', '#8b95a8', 4, { o: 0.7 });
  s += shadow(ellipse(606, 800, 34, 30), 4, 10, 8) + solid(ellipse(606, 800, 34, 30), dark(575, 772, 640, 832, '#697389'), { depth: 9, hi: 0.5, rim: 0.7 });
  {
    const tray = rrect(486, 896, 228, 222, 30);
    s += path(tray, '#08090b') + inner(tray, '#000', 8, 18, 10, 0.8) + line(tray, '#77829a', 2, { o: 0.55 });
    // hand-held breathalyser: body, screen, blow tube
    const body = rrect(540, 958, 112, 146, 24);
    s += shadow(body, 8, 12, 9, 0.85);
    const tube = 'M580 962L592 916Q594 908 603 910L622 914Q630 917 628 926L616 970Z';
    s += solid(tube, lg(580, 910, 630, 970, [[0, '#ffffff'], [1, '#8d98ad']]), { depth: 6, hi: 0.4 });
    s += path(ellipse(611, 913, 15, 4.5), '#1a1d24', 'transform="rotate(13 611 913)"');
    s += solid(body, lg(540, 958, 652, 1104, [[0, '#dfe5ef'], [0.45, '#9aa4b7'], [1, '#4b5364']]), { depth: 14, hi: 0.5, rim: 0.8 });
    s += path(rrect(554, 980, 84, 52, 8), '#08130f') + text(596, 1016, '0,00', 30, '#5dffa0', { weight: 700 });
    s += text(596, 1056, 'mg/L', 18, '#1d2028', { weight: 700 });
    s += path(circle(596, 1080, 13), '#1d2028') + line(circle(596, 1080, 13), '#fff', 1.2, { o: 0.6 });
  }

  // ---- open glovebox with the document wallet ----
  {
    const hole = 'M786 700Q786 684 802 684L1096 690Q1112 692 1110 708L1102 876Q1100 890 1084 890L806 884Q790 884 790 868Z';
    s += line(hole, '#06070a', 14) + path(hole, '#06070a') + inner(hole, '#000', 0, 22, 14, 0.9);
    s += soft(ellipse(1070, 712, 40, 16), '#ffe6b8', 12, 0.55) + path(rrect(1052, 700, 38, 10, 5), '#fff0cf');
    // papers, then the wallet in front of them
    s += `<g transform="rotate(-3 930 770)">${path(rrect(816, 696, 212, 140, 6), '#e9ecf2')}${text(922, 718, 'CERTIFICAT D’IMMATRICULATION', 12, '#1d2a44', { weight: 800 })}${line('M840 727H1004', '#8b95a8', 3)}</g>`;
    s += `<g transform="rotate(4 990 780)">${path(rrect(920, 728, 160, 116, 6), '#b9e6b4')}${text(1000, 748, 'ASSURANCE', 16, '#14401c', { weight: 800, spacing: 1 })}</g>`;
    const wallet = 'M820 768Q820 756 832 756H1056Q1070 758 1068 770L1060 866Q1058 878 1044 878H836Q824 878 824 866Z';
    s += shadow(wallet, 0, -5, 7, 0.55) + solid(wallet, lg(820, 748, 1060, 880, [[0, '#4a6ea8'], [0.5, '#2a456f'], [1, '#162640']]), { depth: 12, hi: 0.4, rim: 0.7, grain: 0.6 });
    s += stitch('M836 772H1050L1044 862H840Z', 0.7);
    // the flap and its press stud
    s += line('M824 790C900 812 990 812 1064 790', '#0e1a30', 3.5) + line('M824 794C900 816 990 816 1064 794', '#9db8e8', 1.3, { o: 0.45 });
    s += path(circle(944, 806, 13), metal(932, 794, 958, 820)) + path(circle(944, 806, 5), '#1d2a44');
    // the lid, hanging open
    const lid = 'M788 890L1100 896Q1116 900 1110 916L1094 950Q1086 960 1070 960L822 954Q806 952 800 942L780 904Q776 890 788 890Z';
    s += shadow(lid, 0, 14, 12, 0.75) + solid(lid, dark(790, 890, 900, 970, '#475061'), { depth: 10, hi: 0.4, rim: 0.5, grain: 0.6 });
    s += solid(rrect(910, 930, 72, 18, 9), '#101216', { depth: 4, hi: 0.3 });
  }

  // ---- passenger door and its pocket ----
  {
    const door = 'M1220 800C1130 830 1090 870 1070 960L850 1180L830 1260L1220 1330Z';
    s += shadow(door, -12, 0, 16, 0.7) + solid(door, dark(880, 900, 1200, 1300, '#353c49'), { depth: 18, hi: 0.2, grain: 0.6 });
    const mouth = 'M874 1100C950 1010 1060 970 1180 964L1190 1100L890 1160Z';
    s += path(mouth, '#06070a');
    // folded high-visibility vest
    const vest = 'M890 1104C904 1056 940 1016 990 1000L1122 974Q1144 972 1148 992L1156 1090C1080 1096 990 1116 902 1150Z';
    s += shadow(vest, 0, 8, 8, 0.7);
    s += path(vest, lg(900, 975, 1150, 1140, [[0, '#f4ff4d'], [0.5, '#d4ee12'], [1, '#86980a']]));
    let v = line('M880 1076C970 1032 1060 1012 1170 1006', '#77829a', 22) + line('M880 1076C970 1032 1060 1012 1170 1006', metal(880, 990, 1170, 1090), 17);
    v += line('M880 1122C970 1082 1060 1062 1170 1056', '#77829a', 22) + line('M880 1122C970 1082 1060 1062 1170 1056', metal(880, 1040, 1170, 1130), 12);
    v += line('M930 1040C980 1052 1040 1040 1100 1020', '#5d6b06', 3, { o: 0.7 }) + line('M1010 995C1020 1040 1040 1090 1060 1110', '#5d6b06', 2.5, { o: 0.5 });
    s += clipped(vest, v) + inner(vest, '#000', 4, 14, 9, 0.45) + inner(vest, '#fff', -3, -4, 3, 0.5);
    const lip = 'M868 1112C930 1150 1040 1100 1190 1078L1200 1170C1070 1180 960 1216 872 1226Z';
    s += shadow(lip, 0, -6, 7, 0.6) + solid(lip, dark(870, 1080, 1000, 1230, '#434b5b'), { depth: 12, hi: 0.4, grain: 0.6, rim: 0.4 });
    s += stitch('M884 1142C950 1166 1050 1120 1186 1100');
  }

  // ---- driver seat, seen from behind ----
  {
    for (const x of [272, 360]) s += line(`M${x} 660V730`, '#06070a', 20) + line(`M${x - 3} 662V726`, metal(x - 8, 660, x + 8, 730), 9);
    const back = 'M178 728C220 704 412 704 454 728C482 750 490 840 474 920C462 1000 472 1100 480 1200H150C162 1100 172 1000 160 920C142 840 150 750 178 728Z';
    s += shadow(back, 18, 8, 20, 0.85) + solid(back, dark(150, 700, 480, 1200, '#414958'), { depth: 34, hi: 0.3, grain: 1, rim: 0.25 });
    s += stitch('M222 726C208 840 222 960 208 1200') + stitch('M412 726C426 840 412 960 426 1200') + stitch('M222 820C290 800 350 800 412 820');
    const pocket = rrect(232, 930, 170, 160, 18);
    s += line(pocket, '#06070a', 3, { o: 0.8 }) + line('M240 938H394', '#697389', 3, { o: 0.6 });
    const head = 'M226 500C262 478 372 478 408 500C434 520 440 590 424 636C412 668 388 676 316 676C246 676 222 668 210 636C194 590 200 520 226 500Z';
    s += shadow(head, 8, 16, 14, 0.8) + solid(head, dark(200, 480, 440, 680, '#525b6c'), { depth: 30, hi: 0.4, grain: 1, rim: 0.45 });
    s += stitch('M232 520C280 504 354 504 402 520') + stitch('M222 626C270 650 364 650 412 626');
  }

  // ---- seat belt on the B pillar ----
  {
    const pillar = 'M-20 560L70 590L112 1210L-20 1240Z';
    s += shadow(pillar, 10, 0, 12, 0.7) + solid(pillar, dark(-20, 560, 120, 900, '#2f3542'), { depth: 14, hi: 0.25, grain: 0.7 });
    s += solid(rrect(34, 634, 48, 76, 18), dark(34, 634, 82, 710, '#596273'), { depth: 8, hi: 0.45, cast: [3, 7, 6, 0.7] });
    s += path(rrect(44, 686, 28, 9, 4), '#06070a');
    const web = 'M44 690L72 690L136 1180L96 1188Z';
    s += shadow(web, 8, 10, 7, 0.75) + path(web, lg(44, 0, 136, 0, [[0, '#7b869c'], [0.5, '#4a5262'], [1, '#2a303b']]));
    s += line('M52 694L107 1182M62 692L122 1180', '#14171d', 2, { o: 0.7 }) + line('M45 692L97 1186', '#c5cee0', 1.6, { o: 0.65 });
    // the latch plate, waiting high on the webbing
    const grip = 'M58 846Q56 832 70 830L122 824Q136 824 138 836L146 896Q146 908 134 910L82 916Q68 916 66 904Z';
    s += shadow(grip, 7, 11, 8, 0.75) + solid(grip, dark(58, 826, 146, 916, '#697389'), { depth: 10, hi: 0.5, rim: 0.7 });
    s += line('M74 866L130 860', '#06070a', 7) + line('M74 871L130 865', '#aab4c8', 1.4, { o: 0.5 });
    const tongue = 'M84 912L132 907L142 984Q144 1002 128 1004L106 1006Q90 1006 89 990Z';
    s += shadow(tongue, 6, 9, 6, 0.7) + solid(tongue, metal(84, 908, 144, 1004), { depth: 6, hi: 0.5, rim: 0.85 });
    s += path(rrect(101, 946, 27, 40, 9), '#171a20', 'transform="rotate(-6 114 966)"');
  }

  // ---- rear bench: cushion, crease and Isofix anchors ----
  {
    const bench = 'M-30 1236C200 1200 420 1196 600 1214C800 1196 1000 1204 1230 1240V1530H-30Z';
    s += shadow(bench, 0, -18, 20, 0.85) + solid(bench, lg(0, 1200, 0, 1500, [[0, '#3d4452'], [0.4, '#282d37'], [1, '#15171c']]), { depth: 22, hi: 0.35, grain: 1, lo: 0 });
    s += line('M-30 1336C200 1310 420 1306 600 1322C800 1306 1000 1314 1230 1340', '#06070a', 16, { o: 0.85 });
    s += line('M-30 1347C200 1321 420 1317 600 1333C800 1317 1000 1325 1230 1351', '#697389', 2, { o: 0.45 });
    s += stitch('M-30 1262C200 1228 420 1224 600 1242C800 1224 1000 1232 1230 1268');
    for (const x of [226, 424]) {
      const slot = rrect(x - 56, 1296, 112, 70, 26);
      s += shadow(slot, 0, 6, 6, 0.6) + path(slot, '#050608') + line(slot, '#77829a', 3, { o: 0.7 }) + inner(slot, '#000', 0, 14, 7, 0.9);
      const bar = `M${x - 28} 1356V1326Q${x - 28} 1314 ${x - 16} 1314H${x + 16}Q${x + 28} 1314 ${x + 28} 1326V1356`;
      s += `<g transform="translate(3 7)">${line(bar, '#000', 13, { o: 0.8, blur: 3 })}</g>` + line(bar, '#5d677a', 12) + `<g transform="translate(-1.5 -2)">${line(bar, '#eef2f9', 4.5)}</g>`;
      const tag = rrect(x - 50, 1238, 100, 44, 8);
      s += shadow(tag, 2, 5, 4, 0.6) + solid(tag, '#2b303b', { depth: 5, hi: 0.4, rim: 0.6 });
      s += text(x, 1268, 'ISOFIX', 20, '#eef2f9', { weight: 800, spacing: 1.5 });
    }
  }

  // ---- warning triangle in its red case ----
  {
    const top = 'M652 1262Q650 1248 668 1248L1076 1262Q1094 1264 1092 1280L1088 1300L650 1284Z';
    const front = 'M650 1284L1088 1300L1082 1354Q1080 1370 1062 1370L672 1354Q654 1352 654 1336Z';
    s += shadow('M650 1270L1090 1282L1080 1370L660 1354Z', 12, 18, 14, 0.85);
    s += solid(top, lg(650, 1248, 800, 1300, [[0, '#ff7a6c'], [1, '#c92a20']]), { depth: 6, hi: 0.45, hiColor: '#ffe1dc' });
    s += solid(front, lg(650, 1284, 700, 1372, [[0, '#d22c22'], [0.5, '#a3170f'], [1, '#5c0805']]), { depth: 12, hi: 0.35, hiColor: '#ffd9d2', rim: 0.6, grain: 0.35 });
    s += line('M652 1285L1087 1301', '#3a0503', 3.5) + line('M654 1289L1086 1305', '#ffb4a8', 1.4, { o: 0.6 });
    for (const x of [700, 1030]) s += solid(rrect(x - 14, x === 700 ? 1276 : 1288, 28, 30, 6), '#14171d', { depth: 5, hi: 0.35 });
    const tri = 'M868 1304L906 1362L830 1360Z';
    s += line(tri, '#fff', 8) + line('M868 1326L883 1350L853 1349Z', '#fff', 3.5);
  }

  s += `<g style="mix-blend-mode:screen">${path('M0 0H1200V1500H0Z', rg(100, 200, 1100, [[0, '#2a3a5c', 0.22], [1, '#2a3a5c', 0]]))}</g>`;
  return k.document(s, { top: 40, bottom: -6, left: 14, right: 14 });
}
