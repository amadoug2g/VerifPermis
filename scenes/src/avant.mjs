// Front of the hatchback, long lens, lit from the top left.
import { createCtx, circle, ellipse, rrect, mirrorX, f } from './kit.mjs';
import { BODY, sym, both, backdrop, tyres, paintBase, mirrors, edges, plate } from './car.mjs';

const zone = (x, y, w, h) => [+(x / 1200).toFixed(4), +(y / 1500).toFixed(4), +(w / 1200).toFixed(4), +(h / 1500).toFixed(4)];
const part = (id, name, role, look, frame, corner, mir) => ({
  id, scene: 'avant', name, role, look, frame: zone(...frame), corner, ...(mir ? { mirrors: zone(...mir) } : {}),
});

export const parts = [
  part('wipers_front', 'les essuie-glaces avant', 'Ils balaient la pluie et les saletés du pare-brise.',
    'Deux longues lames sombres couchées au bas du pare-brise.', [250, 538, 700, 140], 0.3),
  part('washer_jets', 'les gicleurs de lave-glace', 'Ils projettent le liquide lave-glace sur le pare-brise.',
    'Petites buses à l’arrière du capot, près du pare-brise.', [272, 684, 156, 140], 0.6, [772, 684, 156, 140]),
  part('bonnet', 'le capot', 'Il protège le moteur et donne accès aux niveaux.',
    'Large panneau peint entre le pare-brise et la calandre.', [445, 692, 310, 140], 0.3),
  part('indicator_front', 'le clignotant avant', 'Il annonce un changement de direction.',
    'Bande orange à l’extrémité extérieure du bloc optique.', [78, 832, 140, 140], 0.4, [982, 832, 140, 140]),
  part('headlamp', 'le feu avant', 'Il éclaire la route la nuit et par mauvaise visibilité.',
    'Lentille ronde au milieu du bloc optique.', [219, 832, 140, 140], 0.6, [841, 832, 140, 140]),
  part('drl', 'les feux de jour', 'Ils rendent la voiture plus visible en plein jour.',
    'Fine signature lumineuse blanche dans le bloc optique, côté calandre.', [360, 832, 140, 140], 0.4, [700, 832, 140, 140]),
  part('plate_front', 'la plaque d’immatriculation avant', 'Elle identifie le véhicule et doit rester lisible.',
    'Rectangle blanc avec des lettres et des chiffres, sur le pare-chocs.', [420, 976, 360, 142], 0.2),
  part('fog_front', 'le feu de brouillard avant', 'Il éclaire au ras de la route par brouillard ou forte pluie.',
    'Petit projecteur rond dans un coin bas du pare-chocs.', [116, 1018, 158, 146], 1, [926, 1018, 158, 146]),
];

export function draw() {
  const k = createCtx();
  const { lg, rg, path, line, solid, soft, shadow, inner, grain, text, clipped } = k;
  let s = backdrop(k);
  s += tyres(k);
  s += paintBase(k);

  // ---- roof and windscreen ----
  s += clipped(BODY, path('M200 357H1000V398H200Z', lg(260, 357, 900, 398, [[0, '#c8473b'], [0.45, '#8e201b'], [1, '#4d0e0d']])));
  const seal = sym([600, 390], [[480, 390, 350, 393, 278, 405], [240, 500, 196, 600, 158, 700], [300, 718, 460, 724, 600, 724]]);
  s += path(seal, '#06070a');
  const glass = sym([600, 401], [[480, 401, 360, 404, 291, 415], [256, 504, 214, 600, 180, 690], [320, 704, 470, 708, 600, 708]]);
  s += path(glass, lg(0, 400, 0, 710, [[0, '#0b1019'], [0.6, '#152032'], [1, '#202c42']]));
  let inside = '';
  for (const x of [420, 780]) {
    inside += soft(rrect(x - 48, 500, 96, 74, 30), '#000', 3, 0.5) + soft(`M${x - 112} 720C${x - 104} 606 ${x - 74} 582 ${x} 582C${x + 74} 582 ${x + 104} 606 ${x + 112} 720Z`, '#000', 4, 0.45);
  }
  inside += line('M600 402V432', '#05070a', 9) + solid(rrect(560, 430, 80, 32, 12), '#06080b', { depth: 4, hi: 0.3 });
  inside += path('M150 720V672C300 640 480 652 600 650C720 652 900 640 1050 672V720Z', '#05070a', 'opacity=".7"');
  inside += soft('M250 712L500 398H640L400 712Z', lg(300, 680, 620, 420, [[0, '#9fb9e4', 0.02], [1, '#9fb9e4', 0.17]]), 8);
  inside += soft('M452 712L702 398H740L492 712Z', '#9fb9e4', 3, 0.055);
  inside += path('M180 400H1020V436C760 418 440 418 180 446Z', '#9fb9e4', 'opacity=".1"');
  s += clipped(glass, inside) + inner(glass, '#000', 0, 8, 6, 0.65);
  s += line('M293 420C258 508 218 600 186 686', '#8ea0c0', 1.5, { o: 0.55 });
  s += line('M286 383C350 367 480 364 600 364C720 364 850 367 914 383', lg(280, 0, 920, 0, [[0, '#ffe3de', 0.9], [1, '#ffb3a8', 0.2]]), 2);
  // A pillars: a lit face and a turning edge
  s += line('M262 396C226 484 182 592 142 690', lg(262, 396, 150, 690, [[0, '#ffb9ae', 0.55], [1, '#ffb9ae', 0.15]]), 9, { blur: 3 });
  s += line('M276 402C238 500 194 600 156 696', '#2a0505', 3, { o: 0.8 });
  s += line('M924 402C962 500 1006 600 1044 696', '#2a0505', 3, { o: 0.8 });

  // ---- cowl and wipers ----
  const cowl = 'M158 696C300 714 460 720 600 720C740 720 900 714 1042 696L1030 724C880 736 740 740 600 740C460 740 320 736 170 724Z';
  s += solid(cowl, lg(0, 700, 0, 742, [[0, '#1d2128'], [1, '#07080a']]), { depth: 5, hi: 0.2, grain: 0.5 });
  const wiper = (px, py, tx, ty) => {
    const blade = `M${px - 6} ${py - 38}Q${(px + tx) / 2} ${(py + ty) / 2 - 42} ${tx} ${ty}`;
    let w = `<g transform="translate(5 10)">${line(blade, '#000', 15, { o: 0.6, blur: 4 })}</g>`;
    w += line(blade, '#030405', 16);
    w += `<g transform="translate(-1 -3.5)">${line(blade, '#7e8aa3', 5)}</g>` + `<g transform="translate(-1.4 -4.8)">${line(blade, '#e8eefb', 1.4, { o: 0.75 })}</g>`;
    const mx = (px + tx) / 2 + 6;
    const my = (py + ty) / 2 - 32;
    const arm = `M${px} ${py}Q${px + 44} ${py - 32} ${mx} ${my}`;
    w += `<g transform="translate(3 7)">${line(arm, '#000', 9, { o: 0.5, blur: 3 })}</g>`;
    w += line(arm, '#161a21', 10) + `<g transform="translate(-1 -2.5)">${line(arm, '#8b96ac', 2.2, { o: 0.8 })}</g>`;
    w += line(`M${mx - 30} ${my + 3}L${mx + 22} ${my - 5}`, '#232832', 13);
    w += shadow(circle(px, py, 12), 3, 5, 4) + path(circle(px, py, 12), rg(px - 4, py - 5, 17, [[0, '#6a7488'], [0.5, '#1d2128'], [1, '#050607']]));
    return w;
  };
  s += wiper(286, 706, 590, 660);
  s += wiper(660, 712, 952, 652);

  // ---- bonnet ----
  const bonnet = 'M176 734C330 746 470 750 600 750C730 750 870 746 1024 734C1068 760 1100 796 1120 836C960 848 800 856 600 856C400 856 240 848 80 836C100 796 132 760 176 734Z';
  s += line(bonnet, '#180303', 6, { o: 0.9 });
  s += path(bonnet, lg(140, 730, 760, 880, [[0, '#ab2e25'], [0.45, '#8c1e1a'], [1, '#55100e']]));
  let p = '';
  p += soft('M120 830C190 770 280 744 440 748L390 848C280 846 190 842 120 830Z', '#ff8d7c', 20, 0.22);
  p += soft(ellipse(390, 764, 220, 9), '#ffd0c8', 6, 0.3);
  p += soft('M820 750C940 756 1060 790 1130 846L900 856C886 808 862 776 820 750Z', '#1c0303', 18, 0.5);
  p += soft('M421 748C409 784 393 820 377 854L410 857C424 820 444 784 458 748Z', '#2a0505', 7, 0.5);
  p += soft('M779 748C791 784 807 820 823 854L790 857C776 820 756 784 742 748Z', '#2a0505', 7, 0.6);
  s += clipped(bonnet, p);
  s += line('M420 750C408 786 392 820 376 852', '#ffd9d3', 2, { o: 0.65 });
  s += line('M780 750C792 786 808 820 824 852', '#e89a92', 1.6, { o: 0.35 });
  s += inner(bonnet, '#ffd5cf', 0, -4, 2, 0.4);
  s += line('M176 734C132 760 100 796 80 836', '#ffc8c0', 1.6, { o: 0.7 });
  // shut line and leading edge
  s += line('M80 839C240 852 400 860 600 860C800 860 960 852 1120 839', '#130202', 4.5);
  s += line('M84 844C240 857 400 865 600 865C800 865 960 857 1116 844', lg(80, 0, 1120, 0, [[0, '#ffc9c0', 0.7], [0.5, '#e8948a', 0.4], [1, '#b0554d', 0.2]]), 1.8);

  // ---- washer nozzles: low moulded plastic with two orifices ----
  for (const x of [350, 850]) {
    const base = `M${x - 34} 772C${x - 28} 760 ${x - 16} 754 ${x} 754C${x + 16} 754 ${x + 28} 760 ${x + 34} 772C${x + 20} 777 ${x - 20} 777 ${x - 34} 772Z`;
    s += soft(ellipse(x + 7, 777, 38, 5), '#000', 3, 0.7);
    s += line(base, '#200404', 3);
    s += solid(base, lg(x - 26, 754, x + 20, 778, [[0, '#687182'], [0.4, '#23272f'], [1, '#08090b']]), { depth: 5, hi: 0.35, rim: 0.65 });
    s += path(rrect(x - 17, 761, 34, 5, 2.5), '#010102') + line(`M${x - 15} 767.5H${x + 15}`, '#aeb9ce', 1.1, { o: 0.7 });
  }

  // ---- bumper ----
  const bumper = 'M50 866C240 862 420 868 600 868C780 868 960 862 1150 866C1162 940 1162 1040 1152 1130C1148 1176 1130 1194 1082 1196C920 1204 750 1206 600 1206C450 1206 280 1204 118 1196C70 1194 52 1176 48 1130C38 1040 38 940 50 866Z';
  let bp = path('M0 860H1200V1215H0Z', lg(0, 860, 0, 1200, [[0, '#7a1916'], [0.2, '#85201b'], [0.45, '#701513'], [0.75, '#530e0d'], [1, '#2f0707']]));
  bp += soft('M60 970C160 950 300 962 420 958L404 1000C300 1010 160 1004 50 1030Z', '#ff8a78', 18, 0.2);
  bp += soft('M980 880C1090 910 1150 1020 1150 1200L1060 1210C1080 1080 1060 960 980 880Z', '#180202', 22, 0.7);
  bp += line('M66 870C50 950 50 1070 66 1150', '#ffb4a8', 8, { o: 0.4, blur: 5 });
  bp += line('M1134 870C1150 950 1150 1070 1134 1150', '#93a8d0', 6, { o: 0.3, blur: 4 });
  s += clipped(bumper, bp);
  for (const d of both('M300 1052C290 1080 280 1130 250 1168')) s += line(d, '#1d0303', 2.6, { o: 0.65 }) + `<g transform="translate(-2.6 0)">${line(d, '#f09a8e', 1.2, { o: 0.45 })}</g>`;

  // wheel arch cladding and black lower lip
  for (const d of both('M46 1040C62 1052 70 1090 72 1130C74 1168 92 1188 130 1194L118 1198C72 1196 52 1178 48 1134Z')) {
    s += solid(d, lg(0, 1040, 0, 1200, [[0, '#20242c'], [1, '#0b0c0f']]), { depth: 4, hi: 0.25, grain: 0.6 });
  }
  const lip = 'M118 1180C300 1190 450 1192 600 1192C750 1192 900 1190 1082 1180C1074 1206 1052 1216 1000 1218C860 1224 720 1226 600 1226C480 1226 340 1224 200 1218C148 1216 126 1206 118 1180Z';
  s += solid(lip, lg(0, 1180, 0, 1226, [[0, '#2a2f38'], [0.3, '#15171c'], [1, '#08090b']]), { depth: 6, hi: 0.25, grain: 0.6 });
  s += line('M122 1183C300 1193 450 1195 600 1195C750 1195 900 1193 1078 1183', '#aab4c8', 1.4, { o: 0.45 });

  // ---- grille: one wide gloss black mouth between the lamps ----
  const grille = 'M486 872C540 874 660 874 714 872C722 898 748 946 776 966C766 978 744 982 724 982H476C456 982 434 978 424 966C452 946 478 898 486 872Z';
  s += line(grille, '#1a0303', 7);
  s += path(grille, lg(0, 870, 0, 964, [[0, '#15181e'], [1, '#07080b']]));
  let fins = '';
  for (let y = 884; y < 980; y += 13) {
    fins += line(`M420 ${y}C500 ${y + 3} 700 ${y + 3} 780 ${y}`, '#05060a', 6, { cap: 'butt' });
    fins += line(`M420 ${y + 3.6}C500 ${y + 6.6} 700 ${y + 6.6} 780 ${y + 3.6}`, lg(440, 0, 760, 0, [[0, '#8f9bb2'], [0.55, '#404755'], [1, '#2a2f39']]), 1.6);
  }
  s += clipped(grille, fins) + inner(grille, '#000', 0, 8, 5, 0.7);
  s += line('M488 870C540 872 660 872 712 870', lg(486, 0, 714, 0, [[0, '#f3f6fb'], [0.5, '#8a93a5'], [1, '#49515e']]), 3);
  s += line('M426 968C436 980 456 984 476 984H724C744 984 764 980 774 968', lg(430, 0, 770, 0, [[0, '#aab4c8'], [1, '#3a404c']]), 1.8);

  // ---- lower intake ----
  const mesh = k.add('mesh', (id) => `<pattern id="${id}" width="24" height="20" patternUnits="userSpaceOnUse"><path d="M0 10L6 2H18L24 10L18 18H6Z" fill="#020304" stroke="#353c48" stroke-width="2"/></pattern>`);
  const intake = 'M318 1102C400 1108 800 1108 882 1102C876 1134 858 1162 836 1170C760 1178 440 1178 364 1170C342 1162 324 1134 318 1102Z';
  s += line(intake, '#160202', 7);
  s += path(intake, '#0a0b0f') + path(intake, `url(#${mesh})`) + inner(intake, '#000', 0, 24, 11, 0.9);
  s += line('M368 1172C440 1180 760 1180 832 1172', lg(360, 0, 840, 0, [[0, '#cbd4e4'], [1, '#4b5362']]), 2.6);
  s += line('M322 1104C400 1110 800 1110 878 1104', '#000', 4, { o: 0.7 });

  // ---- lamps and fogs ----
  for (const side of [-1, 1]) {
    const m = (d) => (side < 0 ? d : mirrorX(d));
    const X = (x) => (side < 0 ? x : 1200 - x);
    const lit = side < 0 ? 1 : 0.65;
    // headlamp: one glass volume, slim and level
    const unit = m('M70 856C90 848 150 852 250 860C350 868 440 870 494 872C496 892 492 916 480 928C400 942 250 944 150 938C110 934 86 920 76 900C70 886 68 868 70 856Z');
    s += line(unit, '#140202', 7);
    s += path(unit, lg(0, 850, 0, 944, [[0, '#39424f'], [0.42, '#0b0e14'], [1, '#1d2532']]));
    let lamp = '';
    // indicator strip: amber light guide in the outer third
    const amber = m('M60 840L222 852C214 884 208 914 196 950L60 950Z');
    lamp += path(amber, lg(X(70), 850, X(210), 945, [[0, '#8a4d08'], [0.5, '#5a2e00'], [1, '#2a1500']]));
    for (const [y, w, c] of [[878, 15, '#ffad1f'], [902, 12, '#e98c00']]) {
      const g = m(`M86 ${y - 6}C110 ${y} 150 ${y + 3} 198 ${y + 5}`);
      lamp += line(g, '#ff9f0a', w + 12, { o: 0.3, blur: 7 }) + line(g, c, w) + line(g, '#ffe6b0', w * 0.25, { o: 0.9 });
    }
    lamp += line(m('M224 850C216 884 210 914 198 950'), '#04050a', 6) + line(m('M229 851C221 885 215 915 203 950'), '#c6d0e4', 1.6, { o: 0.6 });
    // projector lens in its chrome ring
    const cx = X(289);
    lamp += path(circle(cx, 902, 37), lg(cx - 32, 868, cx + 32, 936, [[0, '#e4eaf5'], [0.35, '#5f6a7e'], [0.65, '#171b24'], [1, '#8792a8']]));
    lamp += path(circle(cx, 902, 30), '#04060a');
    lamp += path(circle(cx, 902, 26), rg(cx - 7, 893, 38, [[0, '#a9c4ee'], [0.33, '#34517f'], [0.72, '#101a2f'], [1, '#05080f']]));
    lamp += line(`M${cx - 17} 893Q${cx - 11} 882 ${cx + 3} 881`, '#fff', 3, { o: 0.8 }) + path(circle(cx + 10, 913, 2.2), '#cfe0ff', 'opacity=".7"');
    lamp += line(m('M246 870C236 886 232 908 236 930'), '#c6d0e4', 1.3, { o: 0.45 }) + line(m('M332 872C342 890 344 912 338 932'), '#c6d0e4', 1.3, { o: 0.45 });
    // daytime running signature at the inner end
    const sig = m('M360 888L462 890Q478 890 476 904L472 916Q470 924 458 924L392 926');
    lamp += line(sig, '#8fbcff', 24, { o: 0.4, blur: 8 });
    lamp += line(sig, '#d8e7ff', 9) + line(sig, '#fff', 4);
    lamp += line(m('M376 907L450 908'), '#d8e7ff', 4, { o: 0.75 });
    lamp += path(m('M60 846L330 868L250 878L76 866Z'), '#fff', 'opacity=".09"');
    s += clipped(unit, lamp) + inner(unit, '#000', 0, 8, 5, 0.45);
    s += line(m('M72 855C92 848 150 853 250 861C350 869 440 871 492 873'), '#eef3fc', 2, { o: 0.8 * lit });
    s += line(m('M150 937C250 943 400 941 479 928'), '#b9c4da', 1.3, { o: 0.5 });

    // fog lamp in its pocket
    const nest = m('M108 1056C160 1048 244 1056 276 1072C268 1112 250 1140 224 1150C182 1156 134 1146 116 1124C106 1104 104 1078 108 1056Z');
    s += line(nest, '#160202', 6);
    s += solid(nest, lg(X(108), 1050, X(260), 1155, [[0, '#2a303b'], [0.45, '#101217'], [1, '#07080b']]), { depth: 9, hi: 0.2, grain: 0.5 });
    const fx = X(187);
    s += shadow(circle(fx, 1100, 38), 3, 5, 4, 0.8);
    s += path(circle(fx, 1100, 38), lg(fx - 36, 1064, fx + 36, 1136, [[0, '#d5ddeb'], [0.28, '#646e81'], [0.55, '#181b22'], [0.8, '#59647a'], [1, '#20242d']]));
    s += path(circle(fx, 1100, 31), '#06080b');
    s += path(circle(fx, 1100, 28), rg(fx - 8, 1091, 40, [[0, '#c6d6f2'], [0.35, '#667896'], [0.75, '#222c40'], [1, '#0e131e']]));
    let ribs = '';
    for (let x = fx - 24; x <= fx + 24; x += 6) ribs += line(`M${x} 1070V1130`, '#dce7fb', 1, { o: 0.28 });
    s += clipped(circle(fx, 1100, 28), ribs);
    s += path(circle(fx, 1100, 8), rg(fx - 3, 1097, 11, [[0, '#f4f8ff'], [1, '#56668a']]));
    s += line(`M${fx - 21} 1090Q${fx - 10} 1076 ${fx + 7} 1075`, '#fff', 2.4, { o: 0.75 });
  }

  s += plate(k, 430, 1012);
  s += mirrors(k);
  s += edges(k);
  for (const d of both('M80 1320H230')) s += line(d, '#d6e7ff', 6, { o: 0.14, blur: 8 });
  s += soft(ellipse(600, 1322, 400, 14), '#7d2420', 17, 0.35);
  s += soft(rrect(440, 1296, 320, 24, 8), '#cfd8ea', 13, 0.09);
  s += grain(BODY, 0.14, 0.8);

  return k.document(s, { top: 60, bottom: 40, left: 8, right: 8 });
}
