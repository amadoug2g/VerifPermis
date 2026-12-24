// Left side in two framed views: the open rear door and its jamb, then the rear wheel and fuel flap.
// Side elevation of the same five-door hatchback. The rear door is hinged on the B pillar and swung out
// towards us: seen from slightly behind, it shows its shut edge (nearest) and its inner trim.
import { createCtx, circle, ellipse, rrect, polar, f } from './kit.mjs';

const zone = (x, y, w, h) => [+(x / 1200).toFixed(4), +(y / 1500).toFixed(4), +(w / 1200).toFixed(4), +(h / 1500).toFixed(4)];
const part = (id, name, role, look, frame, corner) => ({ id, scene: 'cote', name, role, look, frame: zone(...frame), corner });

export const parts = [
  part('door_handle', 'la poignée de porte', 'Elle permet d’ouvrir la portière depuis l’extérieur.',
    'Barre peinte dans un creux, sur la porte avant.', [56, 428, 180, 156], 0.4),
  part('child_lock', 'la sécurité enfant', 'Elle empêche un enfant d’ouvrir la porte arrière de l’intérieur.',
    'Petite commande ronde sur la tranche de la porte arrière ouverte.', [250, 500, 158, 178], 0.5),
  part('pressure_plate', 'la plaque de pression des pneus', 'Elle indique la pression à mettre selon la charge.',
    'Étiquette avec un tableau, sur le montant dans l’ouverture de porte.', [476, 394, 146, 236], 0.15),
  part('fuel_flap', 'la trappe à carburant', 'Elle protège le bouchon du réservoir.',
    'Volet ouvert sur l’aile arrière, avec un bouchon.', [950, 782, 226, 194], 0.3),
  part('tyre_sidewall', 'le flanc du pneu', 'Les inscriptions y donnent les dimensions et les caractéristiques du pneu.',
    'Anneau de gomme avec des inscriptions, autour de la jante.', [650, 890, 290, 142], 0.4),
  part('tyre_twi', "le repère du témoin d'usure", "Il indique où regarder, dans la rainure, le témoin qui montre l'usure du pneu.",
    'Petite inscription avec un triangle sur le bord du pneu, reprise en grand à côté.', [82, 1040, 528, 356], 0.3),
];

export function draw() {
  const k = createCtx();
  const { lg, rg, path, line, solid, soft, shadow, inner, grain, text, clipped } = k;
  let s = '';
  const dark = (x, y, x2, y2, top = '#383f4c') => lg(x, y, x2, y2, [[0, top], [0.5, '#20242c'], [1, '#0f1115']]);
  const metal = (x, y, x2, y2) => lg(x, y, x2, y2, [[0, '#eef2f9'], [0.3, '#98a2b5'], [0.65, '#4b5364'], [1, '#252a34']]);
  const red = (y0, y1) => lg(0, y0, 0, y1, [[0, '#a82c24'], [0.45, '#861e19'], [1, '#3c0a09']]);
  const framed = (y, h, body) => {
    const d = rrect(40, y, 1120, h, 34);
    return path(d, lg(0, y, 0, y + h, [[0, '#222b3b'], [1, '#12161e']])) + clipped(d, body) + line(d, '#3a424f', 2);
  };

  // =============== view 1: front door, open rear door, jamb, opening, tail ===============
  let a = path('M40 686H1160V740H40Z', '#0c0e12');
  // body shell: long flat roof, spoiler, steep hatch tail
  a += soft(ellipse(640, 736, 540, 12), '#000', 7);
  a += soft(ellipse(320, 744, 70, 6), '#000', 4);
  const body = 'M20 172C300 140 700 136 960 162C990 166 1012 170 1030 178L1052 186C1088 240 1122 322 1136 392C1146 440 1150 520 1146 590C1144 640 1136 668 1120 682L20 690Z';
  a += path(body, red(150, 690));
  let p = soft('M20 420C300 405 800 405 1160 420V446C800 432 300 432 20 448Z', '#ffc5bb', 7, 0.3);
  p += soft('M20 600C300 580 800 580 1160 600V660C800 640 300 640 20 660Z', '#1c0303', 16, 0.5);
  a += clipped(body, p);
  a += line('M20 172C300 140 700 136 960 162C990 166 1012 170 1030 178L1052 186C1088 240 1122 322 1136 392C1146 440 1150 520 1146 590', '#ffd0c8', 2.2, { o: 0.75 });
  a += solid('M956 152L1042 176L1056 192L1010 184C990 172 970 166 950 164Z', '#14171d', { depth: 4, hi: 0.35 });
  a += line('M20 392C300 372 800 372 1140 398', '#1d0303', 4, { o: 0.8 }) + line('M20 397C300 377 800 377 1140 403', '#ffb4a8', 1.4, { o: 0.55 });
  // tail lamp wrapping round the corner
  const tail = 'M1094 396L1140 406C1146 440 1148 480 1146 512L1104 500C1102 464 1100 430 1094 396Z';
  a += line(tail, '#130202', 6) + path(tail, lg(1094, 396, 1148, 512, [[0, '#ff5a4c'], [0.5, '#c9140c'], [1, '#5c0604']])) + line('M1100 408L1138 418', '#ffd0ca', 2.4, { o: 0.7 });
  // front door: window and handle
  const win = 'M20 208C110 200 200 198 318 196L322 372C230 372 110 376 20 382Z';
  a += line(win, '#07080a', 14) + path(win, lg(20, 190, 300, 380, [[0, '#2a3752'], [1, '#0b1019']])) + soft('M90 196H150L70 376H20V330Z', '#9fb9e4', 4, 0.14);
  a += line('M352 188V672', '#180303', 4) + line('M356 190V670', '#ff9a8c', 1.1, { o: 0.35 });
  {
    const cup = 'M90 490C104 474 204 472 218 488C226 514 198 532 154 532C108 534 82 514 90 490Z';
    a += path(cup, lg(0, 476, 0, 534, [[0, '#260505'], [1, '#77201b']])) + inner(cup, '#000', 0, 11, 6, 0.75);
    a += line('M98 522C128 537 182 537 210 520', '#ffb4a8', 1.4, { o: 0.55 });
    const grip = 'M88 492C92 478 108 476 130 476C168 474 204 476 214 482C224 488 222 502 208 504C174 500 130 500 104 506C90 508 85 500 88 492Z';
    a += shadow(grip, 3, 11, 6, 0.8) + solid(grip, lg(0, 476, 0, 508, [[0, '#d0493d'], [0.45, '#8e201b'], [1, '#3d0a09']]), { depth: 6, hi: 0.45, hiColor: '#ffe1dc', rim: 0.7 });
    a += line('M102 486C136 482 176 482 208 486', '#fff', 2.5, { o: 0.55, blur: 0.8 });
  }
  // quarter window behind the rear door
  const quarter = 'M930 202C962 204 990 210 1008 220C1036 262 1058 310 1070 352L938 364Z';
  a += line(quarter, '#07080a', 14) + path(quarter, lg(930, 200, 1070, 370, [[0, '#2a3752'], [1, '#0b1019']])) + soft('M964 210L992 218L952 356H940V300Z', '#9fb9e4', 3, 0.15);

  // the rear door opening, ending in the curve over the wheel arch
  const open = 'M470 198C620 190 780 190 892 200C906 260 912 340 912 420C912 500 902 540 878 566C846 598 822 636 812 674H470Z';
  a += line(open, '#1d0303', 14) + path(open, '#07080a');
  let cab = '';
  const far = 'M648 228C720 222 800 224 868 232C882 280 890 330 892 380L648 384Z';
  cab += path(far, lg(648, 224, 890, 384, [[0, '#1c2538'], [1, '#0c111b']])) + line(far, '#3a424f', 2, { o: 0.8 });
  cab += line('M756 226V384', '#07080a', 14) + soft('M668 232L694 232L664 380H650Z', '#9fb9e4', 3, 0.1);
  cab += line('M648 396C740 390 820 390 896 398', '#2f3743', 7);
  // the rear bench in profile: the car faces left, so the backrest leans towards the tail
  const back = 'M742 576C752 496 778 400 806 346C818 322 858 326 868 350C878 372 870 396 862 420C846 476 838 540 840 600C820 626 764 620 742 576Z';
  const head = 'M818 238C826 222 868 222 878 242C886 262 874 302 862 312C848 320 826 316 818 304C808 284 810 254 818 238Z';
  const seat = 'M566 572C570 548 600 540 640 546L790 558C830 560 848 578 842 610C838 632 820 640 794 640L612 630C576 628 562 604 566 572Z';
  cab += line('M830 312L820 350M856 312L844 350', '#697389', 7);
  cab += solid('M600 626L800 636L792 674H616Z', dark(600, 626, 800, 674), { depth: 8, hi: 0.2 });
  for (const d of [back, head, seat]) cab += solid(d, dark(600, 230, 880, 650, '#465064'), { depth: 16, hi: 0.3, grain: 0.9, rim: 0.3 });
  cab += line('M764 574C774 500 796 410 822 356M586 570C660 572 740 584 818 590', '#8b95a8', 1.8, { dash: '8 7', o: 0.5 });
  a += clipped(open, cab) + inner(open, '#000', 0, 20, 14, 0.7) + line(open, '#697389', 2.6, { o: 0.55 });
  // B pillar face, painted, inside the opening: hinges, striker side and the pressure label
  const pillar = 'M470 198L626 194C622 340 624 520 634 674H470Z';
  a += shadow(pillar, 8, 0, 9, 0.7) + solid(pillar, lg(470, 0, 634, 0, [[0, '#4d0e0d'], [0.35, '#8a1f1a'], [1, '#5a1110']]), { depth: 12, hi: 0.2, hiColor: '#ffd9d2' });
  a += line('M626 196C622 340 624 520 634 674', '#06070a', 12) + line('M618 198C614 340 616 520 626 672', '#ffb4a8', 1.2, { o: 0.4 });
  {
    const lab = rrect(486, 408, 126, 208, 8);
    a += shadow(lab, 3, 6, 5, 0.65) + path(lab, lg(486, 408, 612, 616, [[0, '#fbfcfe'], [1, '#cdd3de']]));
    a += path('M486 416Q486 408 494 408H604Q612 408 612 416V444H486Z', '#14171d');
    a += `<g transform="translate(516 426)" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M-10 -11C-16 -4 -16 5 -11 10H11C16 5 16 -4 10 -11 M-11 10V14 M0 10V14 M11 10V14 M0 -10V1 M0 5v.5"/></g>`;
    a += text(574, 433, 'bar', 22, '#fff', { weight: 700 });
    a += line('M486 478H612M486 512H612M486 546H612M486 580H612', '#8b95a8', 1.4, { cap: 'butt' }) + line('M532 444V580M572 444V580', '#8b95a8', 1.4, { cap: 'butt' });
    a += text(552, 468, 'AV', 17, '#14171d', { weight: 800 }) + text(592, 468, 'AR', 17, '#14171d', { weight: 800 });
    for (const [y, l, r] of [[502, '2.3', '2.1'], [536, '2.5', '2.9'], [570, '2.3', '2.1']]) a += text(552, y, l, 18, '#14171d', { weight: 600 }) + text(592, y, r, 18, '#14171d', { weight: 600 });
    for (const [y, n] of [[495, 2], [529, 5]]) for (let i = 0; i < n; i++) a += path(circle(496 + (i % 3) * 12, y - 5 + Math.floor(i / 3) * 13, 4), '#14171d');
    a += path(circle(509, 563, 11), 'none', 'stroke="#14171d" stroke-width="4"');
    a += text(549, 604, '205/55 R16', 15, '#14171d', { weight: 700 });
  }
  // sill under the doors
  const sill = 'M20 674H830L822 706H20Z';
  a += solid(sill, dark(0, 674, 0, 708, '#2f3540'), { depth: 6, hi: 0.35, grain: 0.7 });
  a += path('M868 690C884 634 940 604 1010 604C1082 604 1132 640 1146 690Z', '#06070a') + line('M862 692C878 626 938 594 1010 594C1088 594 1140 634 1154 692', '#15171c', 16);

  a += path(circle(1008, 758, 134), '#14161b') + line(circle(1008, 758, 128), '#596273', 2, { o: 0.6 }) + line(circle(1008, 758, 104), '#06070a', 4) + line(circle(1008, 759, 104), '#8b95a8', 1, { o: 0.4 }) + path(circle(1008, 758, 80), metal(930, 680, 1080, 830)) + path(circle(1008, 758, 70), '#0b0d11');

  // the open door itself, hinged at x 470: the far end is shorter than the near edge
  const inside = 'M330 160C378 168 432 184 470 200V672L330 722Z';
  a += shadow(inside, 20, 18, 18, 0.75);
  a += solid(inside, dark(330, 170, 480, 720, '#414a5a'), { depth: 9, hi: 0.3, grain: 0.6 });
  const glass = 'M344 186C382 194 424 206 456 218L458 378L344 376Z';
  a += line(glass, '#06070a', 12) + path(glass, lg(344, 190, 458, 380, [[0, '#2a3752'], [1, '#0b1019']])) + soft('M378 196L408 204L356 372H344V318Z', '#9fb9e4', 3, 0.15);
  a += line('M334 396L468 396', '#06070a', 7) + line('M334 401L468 400', '#aab4c8', 2, { o: 0.55 });
  const arm = 'M346 478C384 476 430 482 462 492L462 522C428 514 384 510 346 512Z';
  a += shadow(arm, 2, 10, 7, 0.8) + solid(arm, dark(346, 476, 420, 530, '#697389'), { depth: 9, hi: 0.45, rim: 0.5 });
  a += solid(rrect(376, 436, 48, 20, 9), metal(376, 436, 424, 456), { depth: 4, hi: 0.4, cast: [2, 4, 4, 0.7] });
  a += path(ellipse(408, 602, 34, 62), '#0a0b0e') + line(ellipse(408, 602, 34, 62), '#697389', 1.6, { o: 0.6 });
  for (let r = 12; r < 56; r += 11) a += line(ellipse(408, 602, r * 0.54, r), '#4a5262', 2.6, { dash: '2 6' });
  for (const y of [414, 640]) {
    a += solid(rrect(460, y - 17, 30, 34, 6), dark(460, y - 17, 490, y + 17, '#697389'), { depth: 5, hi: 0.45, cast: [3, 5, 4, 0.7] });
    a += line(`M470 ${y - 21}V${y + 21}`, metal(464, y, 478, y), 8) + path(circle(483, y, 3.5), '#08090b');
  }
  // shut edge, facing us: painted metal, narrow round the window, full width below
  const edge = 'M282 140C296 140 320 148 332 160L344 190V378L360 398L356 716Q354 732 338 736L292 748Q276 748 274 732L270 404Q270 392 278 380V160Q276 146 282 140Z';
  a += line(edge, '#130202', 5) + path(edge, lg(270, 0, 362, 0, [[0, '#d0493d'], [0.4, '#a3271f'], [1, '#540d0c']]));
  a += inner(edge, '#000', 5, 6, 5, 0.45) + line('M278 160V380Q270 392 270 404L274 732', '#ffd0c8', 2.4, { o: 0.85 });
  a += solid(rrect(296, 420, 34, 70, 9), '#14171d', { depth: 5, hi: 0.3 }) + line('M313 434V474', metal(304, 434, 322, 474), 11) + path(circle(313, 455, 9), '#08090b');
  a += path(circle(313, 400, 7), metal(306, 393, 320, 407)) + path(circle(313, 714, 8), metal(305, 706, 321, 722));
  {
    const cx = 315;
    const plate = rrect(cx - 37, 516, 74, 146, 34);
    a += shadow(plate, 4, 7, 5, 0.7) + solid(plate, dark(cx - 37, 516, cx + 37, 662, '#475061'), { depth: 10, hi: 0.4, rim: 0.6 });
    a += `<g transform="translate(${cx} 554)" fill="none" stroke="#f2f5fb" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="-7" cy="-17" r="7" fill="#f2f5fb"/><path d="M-10 -4L-13 12H1L5 24 M-10 0L3 5"/><path d="M9 -10V-15Q9 -22 15 -22Q21 -22 21 -15V-10" stroke-width="3.4"/><rect x="7" y="-10" width="16" height="13" rx="2" fill="#f2f5fb" stroke="none"/></g>`;
    a += path(circle(cx, 620, 27), metal(cx - 27, 593, cx + 27, 647)) + path(circle(cx, 620, 19), '#171a20') + line(`M${cx - 12} 629L${cx + 12} 611`, '#ffbf0f', 8);
  }
  a += grain(body, 0.1, 0.8);
  s += framed(110, 640, a);

  // =============== view 2: rear wing, fuel flap, wheel ===============
  const cx = 795;
  const cy = 1155;
  let b = path('M40 1402H1160V1460H40Z', '#0b0d11') + soft(ellipse(cx, 1410, 190, 11), '#000', 6);
  const wing = 'M20 760H1100C1130 850 1150 960 1152 1050C1156 1150 1152 1240 1132 1300L1070 1316H20Z';
  b += path(wing, red(760, 1310));
  let q = soft('M20 790C400 778 800 782 1160 806V836C800 810 400 808 20 820Z', '#ffc5bb', 7, 0.3);
  q += soft('M20 1150C300 1130 700 1130 1160 1150V1260C700 1240 300 1240 20 1260Z', '#1c0303', 22, 0.5);
  b += clipped(wing, q);
  b += line('M1100 760C1130 850 1150 960 1152 1050C1156 1150 1152 1240 1132 1300', '#ffd0c8', 2, { o: 0.6 });
  // rear door seam in front of the arch
  b += line('M466 760C480 850 488 960 488 1050', '#180303', 4) + line('M471 762C485 850 493 960 493 1050', '#ff9a8c', 1.2, { o: 0.35 });
  b += solid('M20 1250H512L502 1318H20Z', dark(0, 1250, 0, 1318, '#2f3540'), { depth: 8, hi: 0.3, grain: 0.7 });
  // arch and wheel
  b += path(`M${cx - 278} 1318V${cy}A278 278 0 0 1 ${cx + 278} ${cy}V1318Z`, '#050607');
  b += line(`M${cx - 289} 1310V${cy}A289 289 0 0 1 ${cx + 289} ${cy}V1310`, '#15171c', 22);
  b += line(`M${cx - 301} 1308V${cy}A301 301 0 0 1 ${cx + 301} ${cy}V1308`, '#ffb4a8', 1.6, { o: 0.45 });
  b += shadow(circle(cx, cy, 255), 8, 8, 14, 0.7);
  b += path(circle(cx, cy, 255), rg(cx - 70, cy - 100, 370, [[0, '#343a46'], [0.6, '#1b1e25'], [1, '#090a0c']]));
  b += line(circle(cx, cy, 252), '#06070a', 6) + line(`M${cx - 247} ${cy + 20}A248 248 0 0 1 ${cx + 60} ${cy - 240}`, '#8b95a8', 2, { o: 0.55 });
  for (const [r, o] of [[237, 0.45], [178, 0.4], [168, 0.3]]) b += line(circle(cx, cy + 2, r), '#000', 3, { o: 0.8 }) + line(circle(cx, cy, r), '#8b95a8', 1, { o });
  const around = (t, mid, r, size, color, weight = 700) => {
    const step = ((size * 0.68) / r) * (180 / Math.PI);
    return [...t].map((ch, i) => {
      const ang = mid + (i - (t.length - 1) / 2) * step;
      const [x, y] = polar(cx, cy, r, ang);
      return text(0, 0, ch, size, color, { weight, tf: `translate(${f(x)} ${f(y)}) rotate(${f(ang + 90)}) translate(0 ${f(size * 0.36)})` });
    }).join('');
  };
  b += around('205/55 R16 91V', 270, 208, 32, '#e3e8f2', 800);
  b += around('TUBELESS', 342, 208, 19, '#8b95a8') + around('DOT 2524', 25, 208, 19, '#8b95a8') + around('MAX 3.5 bar', 90, 208, 19, '#8b95a8');
  // the wear indicator mark, moulded next to the shoulder
  const mark = 197;
  {
    const [x, y] = polar(cx, cy, 217, mark);
    b += `<g transform="translate(${f(x)} ${f(y)}) rotate(${mark - 270})">${path('M0 -24L-9 -9H9Z', '#e3e8f2')}${text(0, 10, 'TWI', 21, '#e3e8f2', { weight: 800, spacing: 1 })}</g>`;
  }
  // alloy wheel
  b += path(circle(cx, cy, 160), metal(cx - 150, cy - 150, cx + 150, cy + 150)) + path(circle(cx, cy, 145), '#0b0d11');
  b += path(circle(cx, cy, 112), '#20242c') + line(circle(cx, cy, 103), '#4a5262', 7, { o: 0.7 });
  b += solid(`M${cx - 108} ${cy - 50}Q${cx - 146} ${cy - 10} ${cx - 108} ${cy + 46}L${cx - 76} ${cy + 28}Q${cx - 88} ${cy} ${cx - 76} ${cy - 30}Z`, '#8e201b', { depth: 6 });
  for (let i = 0; i < 5; i++) {
    const l = `M${cx - 22} ${cy - 32}C${cx - 20} ${cy - 90} ${cx - 28} ${cy - 122} ${cx - 50} ${cy - 147}`;
    const r = `M${cx + 22} ${cy - 32}C${cx + 20} ${cy - 90} ${cx + 28} ${cy - 122} ${cx + 50} ${cy - 147}`;
    const spoke = `${l}Q${cx} ${cy - 161} ${cx + 50} ${cy - 147}C${cx + 28} ${cy - 122} ${cx + 20} ${cy - 90} ${cx + 22} ${cy - 32}Z`;
    b += `<g transform="rotate(${i * 72 + 12} ${cx} ${cy})">${path(spoke, metal(cx - 46, cy - 160, cx + 46, cy - 32))}${line(l, '#eef2f9', 2.4, { o: 0.8 })}${line(r, '#14171d', 3)}</g>`;
  }
  b += line(circle(cx, cy, 152), metal(cx - 150, cy - 150, cx + 150, cy + 150), 17);
  b += line(circle(cx, cy, 143.5), '#0b0d11', 2, { o: 0.8 }) + line(circle(cx, cy, 160), '#eef2f9', 1.4, { o: 0.45 });
  b += solid(circle(cx, cy, 52), metal(cx - 50, cy - 50, cx + 50, cy + 50), { depth: 10, hi: 0.4, rim: 0.6 });
  for (let i = 0; i < 5; i++) {
    const [x, y] = polar(cx, cy, 32, i * 72 + 48);
    b += path(circle(x, y, 7.5), '#14171d');
  }
  b += path(circle(cx, cy, 14), '#2a2f39');
  {
    const [vx, vy] = polar(cx, cy, 153, 108);
    b += `<g transform="rotate(108 ${f(vx)} ${f(vy)})">${path(rrect(vx - 16, vy - 6, 24, 12, 5), '#14171d')}${path(rrect(vx + 4, vy - 7, 10, 14, 3), metal(vx + 4, vy - 7, vx + 14, vy + 7))}</g>`;
  }
  // fuel flap, open, with the screwed cap
  {
    const fx = 1032;
    const fy = 878;
    const bowl = circle(fx, fy, 66);
    b += line(bowl, '#1d0303', 8) + path(bowl, rg(fx - 14, fy - 20, 100, [[0, '#2b303a'], [1, '#07080a']])) + inner(bowl, '#000', 7, 16, 8, 0.85);
    b += line(circle(fx, fy + 2, 66), '#ffb4a8', 1.4, { o: 0.45 });
    b += shadow(circle(fx - 3, fy + 2, 43), 4, 8, 6, 0.85) + solid(circle(fx - 3, fy + 2, 43), dark(fx - 45, fy - 40, fx + 40, fy + 45, '#596273'), { depth: 8, hi: 0.45, rim: 0.7 });
    for (let ang = 0; ang < 360; ang += 24) {
      const [x, y] = polar(fx - 3, fy + 2, 37, ang);
      b += path(circle(x, y, 4), '#08090b');
    }
    b += solid(rrect(fx - 34, fy - 10, 62, 24, 10), dark(fx - 34, fy - 10, fx - 34, fy + 16, '#697389'), { depth: 5, hi: 0.45, cast: [3, 4, 3, 0.8] });
    b += text(fx - 3, fy + 37, 'E10', 14, '#aab4c8', { weight: 800, spacing: 1 });
    const flap = `M${fx + 76} ${fy - 62}C${fx + 100} ${fy - 72} ${fx + 122} ${fy - 58} ${fx + 126} ${fy - 30}C${fx + 132} ${fy} ${fx + 128} ${fy + 36} ${fx + 114} ${fy + 56}C${fx + 100} ${fy + 72} ${fx + 84} ${fy + 66} ${fx + 76} ${fy + 54}C${fx + 86} ${fy + 20} ${fx + 86} ${fy - 24} ${fx + 76} ${fy - 62}Z`;
    b += line(`M${fx + 78} ${fy - 34}L${fx + 62} ${fy - 26}M${fx + 78} ${fy + 30}L${fx + 62} ${fy + 24}`, '#14171d', 9);
    b += shadow(flap, 6, 12, 8, 0.7) + solid(flap, lg(fx + 76, fy - 62, fx + 130, fy + 60, [[0, '#c33a30'], [0.5, '#86201b'], [1, '#420b0a']]), { depth: 9, hi: 0.4, hiColor: '#ffd9d2', rim: 0.7 });
  }

  // magnified: shoulder of the tyre, mark on the sidewall, wear bar in the groove just above
  {
    const mx = 258;
    const my = 1224;
    const r = 166;
    const [tx, ty] = polar(cx, cy, 217, mark);
    b += line(`M${f(tx - 30)} ${f(ty + 14)}L${mx + r - 8} ${my - 50}`, '#f5f6f7', 2.4, { o: 0.9 }) + path(circle(tx - 30, ty + 14, 4.5), '#f5f6f7');
    b += shadow(circle(mx, my, r + 8), 6, 14, 12, 0.85);
    const c = circle(mx, my, r);
    // sidewall below the shoulder
    let t = path(c, lg(0, my - 20, 0, my + r, [[0, '#303640'], [0.5, '#20242c'], [1, '#14161b']]));
    // tread above it, seen over the shoulder
    const treadEdge = `M${mx - r - 10} ${my + 6}C${mx - 80} ${my - 16} ${mx + 80} ${my - 16} ${mx + r + 10} ${my + 6}`;
    const tread = `${treadEdge}V${my - r - 10}H${mx - r - 10}Z`;
    t += solid(tread, lg(0, my - r, 0, my, [[0, '#20242c'], [0.7, '#454d5b'], [1, '#596273']]), { depth: 9, hi: 0.3, grain: 0.9 });
    // shoulder slots and the main groove that holds the bar
    for (const x of [mx - 128, mx - 76, mx + 76, mx + 128]) t += line(`M${x} ${my - r}L${x + (x - mx) * 0.08} ${my - 24}`, '#06070a', 13);
    const groove = `M${mx - 34} ${my - r - 10}H${mx + 34}L${mx + 38} ${my - 12}Q${mx} ${my - 18} ${mx - 38} ${my - 12}Z`;
    t += path(groove, '#050608') + inner(groove, '#000', 9, 0, 5, 0.8) + line(`M${mx + 34} ${my - r}L${mx + 38} ${my - 14}`, '#8b95a8', 2, { o: 0.6 });
    const bar = `M${mx - 36} ${my - 98}H${mx + 36}V${my - 58}H${mx - 36}Z`;
    t += path(`M${mx - 36} ${my - 58}H${mx + 36}V${my - 46}H${mx - 36}Z`, '#14171d');
    t += solid(bar, lg(0, my - 98, 0, my - 58, [[0, '#7c869a'], [1, '#4a5262']]), { depth: 7, hi: 0.5, rim: 0.8, grain: 0.8 });
    t += line(treadEdge, '#8b95a8', 2.4, { o: 0.65 }) + `<g transform="translate(0 10)">${line(treadEdge, '#06070a', 6, { o: 0.8 })}</g>`;
    // moulded mark: raised rubber, lit from above
    const moulded = (dx, dy, color) => `<g transform="translate(${mx + dx} ${my + dy})">${path('M0 14L-24 50H24Z', color)}${text(0, 112, 'TWI', 60, color, { weight: 800, spacing: 4 })}</g>`;
    t += moulded(3, 5, '#050608') + moulded(-1, -1.5, '#eef2f9') + moulded(0, 0, '#aab4c8');
    for (const rr of [250, 290]) t += line(`M${mx - r} ${my + rr - 128}Q${mx} ${my + rr - 150} ${mx + r} ${my + rr - 128}`, '#8b95a8', 1.4, { o: 0.3 });
    b += clipped(c, t) + inner(c, '#000', 8, 14, 12, 0.45);
    b += line(circle(mx, my, r + 4), metal(mx - r, my - r, mx + r, my + r), 8);
  }
  b += grain(wing, 0.1, 0.8);
  s += framed(766, 674, b);

  return k.document(s, { top: 60, bottom: 24, left: 14, right: 14 });
}
