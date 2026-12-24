// Left flank: front door handle, rear door open (child lock, pressure label), fuel flap, rear wheel, tread detail.
import { createCtx, circle, ellipse, rrect, arc, polar, f } from './kit.mjs';

const zone = (x, y, w, h) => [+(x / 1200).toFixed(4), +(y / 1500).toFixed(4), +(w / 1200).toFixed(4), +(h / 1500).toFixed(4)];
const part = (id, name, role, look, frame, corner) => ({ id, scene: 'cote', name, role, look, frame: zone(...frame), corner });

export const parts = [
  part('door_handle', 'la poignée de porte', 'Elle permet d’ouvrir la portière depuis l’extérieur.',
    'Barre peinte dans un creux, sur la porte avant.', [44, 602, 236, 172], 0.4),
  part('child_lock', 'la sécurité enfant', 'Elle empêche un enfant d’ouvrir la porte arrière de l’intérieur.',
    'Petite commande ronde sur la tranche de la porte arrière ouverte.', [452, 804, 176, 190], 0.5),
  part('pressure_plate', 'la plaque de pression des pneus', 'Elle indique la pression à mettre selon la charge.',
    'Étiquette avec un tableau, sur le montant dans l’ouverture de porte.', [636, 556, 172, 248], 0.15),
  part('fuel_flap', 'la trappe à carburant', 'Elle protège le bouchon du réservoir.',
    'Volet ouvert sur l’aile arrière, avec un bouchon.', [862, 560, 270, 230], 0.3),
  part('tyre_sidewall', 'le flanc du pneu', 'Les inscriptions y donnent les dimensions et les caractéristiques du pneu.',
    'Anneau de gomme avec des inscriptions, autour de la jante.', [822, 848, 276, 150], 0.4),
  part('tyre_twi', "le témoin d'usure du pneu", 'Quand la gomme arrive à son niveau, le pneu doit être changé.',
    'Vue agrandie de la bande de roulement, avec une petite barre au fond d’une rainure.', [96, 1128, 318, 314], 1),
];

export function draw() {
  const k = createCtx();
  const { lg, rg, path, line, solid, soft, shadow, inner, grain, text, clipped } = k;
  let s = '';
  const red = (x, y, x2, y2) => lg(x, y, x2, y2, [[0, '#ab2e25'], [0.4, '#86201b'], [0.75, '#5c100f'], [1, '#2f0707']]);
  const dark = (x, y, x2, y2, top = '#383f4c') => lg(x, y, x2, y2, [[0, top], [0.5, '#20242c'], [1, '#0f1115']]);
  const metal = (x, y, x2, y2) => lg(x, y, x2, y2, [[0, '#eef2f9'], [0.3, '#98a2b5'], [0.65, '#4b5364'], [1, '#252a34']]);

  s += path('M0 0H1200V1500H0Z', rg(560, 520, 900, [[0, '#2b3547'], [0.6, '#161b25'], [1, '#0E1013']]));
  s += path('M0 1310H1200V1500H0Z', lg(0, 1310, 0, 1500, [[0, '#090b0e'], [0.4, '#171c25'], [1, '#0E1013']]));
  s += soft(ellipse(960, 1326, 250, 18), '#000', 9) + soft(ellipse(280, 1100, 300, 24), '#000', 16, 0.7);

  // ---- body side ----
  const body = 'M-30 232C200 190 520 186 700 226C860 262 1010 400 1090 520C1170 540 1220 570 1230 620V1130H1182C1180 990 1090 868 962 868C830 868 738 980 734 1112L726 1140H-30Z';
  s += shadow(body, 0, 18, 18, 0.6);
  s += path(body, lg(200, 200, 420, 1150, [[0, '#a02a22'], [0.33, '#8c1e19'], [0.52, '#9a241e'], [0.7, '#5f1110'], [1, '#300707']]));
  let p = soft('M-30 586C200 560 700 570 1230 620V650C700 604 200 596 -30 622Z', '#ffc5bb', 8, 0.35);
  p += soft('M-30 930C300 900 600 910 760 930V1010C500 990 200 990 -30 1010Z', '#1c0303', 20, 0.55);
  p += soft('M-30 1040C200 1026 500 1030 740 1044V1060C500 1048 200 1048 -30 1060Z', '#ff9a8c', 6, 0.3);
  p += soft('M860 500C1000 520 1150 560 1230 640V700C1120 610 960 570 840 556Z', '#ff8d7c', 14, 0.2);
  s += clipped(body, p);
  s += line('M-30 232C200 190 520 186 700 226C860 262 1010 400 1090 520C1170 540 1220 570 1230 620', '#ffd0c8', 2.2, { o: 0.7 });
  // shoulder crease
  s += line('M-30 574C300 540 800 556 1230 620', '#2a0505', 4, { o: 0.7 }) + line('M-30 579C300 545 800 561 1230 625', '#ffb4a8', 1.5, { o: 0.55 });
  // rear quarter window
  const quarter = 'M806 310C890 352 966 430 1022 516C960 524 880 522 812 514Z';
  s += line(quarter, '#08090b', 16) + path(quarter, lg(800, 300, 1020, 520, [[0, '#2a3752'], [1, '#0b1019']]));
  s += soft('M840 330L880 356L830 510H812Z', '#9fb9e4', 3, 0.14);

  // ---- front door: window, handle ----
  const win = 'M-30 270C70 250 190 248 262 262L270 540C170 540 60 546 -30 556Z';
  s += line(win, '#08090b', 18) + path(win, lg(0, 260, 260, 540, [[0, '#24304a'], [1, '#0b1019']]));
  s += soft('M60 256H130L20 548H-30V470Z', '#9fb9e4', 4, 0.14);
  s += line('M284 250V1046', '#150202', 5) + line('M289 252V1044', '#ff9a8c', 1.2, { o: 0.35 });
  {
    const cup = 'M68 660C90 640 236 636 258 658C270 690 240 718 160 720C92 722 56 694 68 660Z';
    s += path(cup, lg(0, 640, 0, 722, [[0, '#260505'], [1, '#77201b']])) + inner(cup, '#000', 0, 14, 8, 0.75);
    s += line('M76 706C110 724 210 724 248 704', '#ffb4a8', 1.6, { o: 0.55 });
    const grip = 'M70 660C74 646 92 642 120 642C170 640 220 642 250 650C264 656 262 676 246 678C200 672 130 674 88 682C72 684 66 674 70 660Z';
    s += shadow(grip, 4, 14, 8, 0.8);
    s += solid(grip, lg(0, 642, 0, 684, [[0, '#d0493d'], [0.45, '#8e201b'], [1, '#3d0a09']]), { depth: 8, hi: 0.45, hiColor: '#ffe1dc', rim: 0.7 });
    s += line('M84 653C130 648 200 648 244 654', '#fff', 3, { o: 0.55, blur: 1 });
    s += path(circle(232, 662, 8), metal(224, 654, 240, 670)) + line('M232 658V666', '#14171d', 2);
  }

  // ---- rear door opening: cabin, seat, jamb ----
  const open = 'M300 262C430 240 640 240 720 262C770 300 800 380 804 520C814 700 800 860 760 940L736 1044H300Z';
  s += line(open, '#1d0303', 16);
  s += path(open, '#07080a');
  let cab = '';
  const seat = 'M470 1044V960C470 930 500 920 640 924L770 932V1044Z';
  const back = 'M520 930C504 760 500 560 530 470C550 420 640 420 668 470C700 560 710 760 700 930Z';
  const head = rrect(552, 322, 104, 108, 40);
  cab += line('M580 430V470M630 430V470', '#596273', 8);
  for (const d of [back, seat, head]) cab += solid(d, dark(500, 300, 720, 1040, '#333a47'), { depth: 26, hi: 0.18, grain: 0.9 });
  cab += line('M556 500C546 640 550 780 560 900M646 500C662 640 664 780 658 900', '#596273', 2, { dash: '8 7', o: 0.45 });
  s += clipped(open, cab) + inner(open, '#000', 0, 26, 18, 0.75);
  s += line(open, '#596273', 3, { o: 0.5 });
  // the jamb, painted, with the rubber seal
  const jamb = 'M694 280C750 304 800 390 806 520C816 700 800 860 762 940L740 1044H656C668 940 668 860 662 760C650 560 660 380 694 280Z';
  s += shadow(jamb, -8, 6, 10, 0.7);
  s += solid(jamb, lg(660, 280, 830, 1040, [[0, '#7e1d18'], [0.5, '#56100e'], [1, '#260505']]), { depth: 24, hi: 0.15, hiColor: '#ffd9d2' });
  const step = 'M760 330C790 390 796 500 796 560C800 700 790 850 748 930L726 1040';
  s += line(step, '#1a0303', 9) + line(step, '#06070a', 3) + `<g transform="translate(-6 0)">${line(step, '#ff9a8c', 1.2, { o: 0.35 })}</g>`;
  s += solid(rrect(742, 842, 30, 58, 9), '#14171d', { depth: 5, hi: 0.3 }) + line('M752 854Q772 871 752 888', metal(750, 850, 772, 892), 7);
  for (const y of [380, 520, 940]) s += path(circle(764 - (y === 940 ? 36 : 0), y, 7), '#1a0303') + line(circle(764 - (y === 940 ? 36 : 0), y + 1, 7), '#ff9a8c', 1, { o: 0.4 });
  s += line('M694 280C660 380 650 560 662 760C668 860 668 940 656 1044', '#06070a', 14) + line('M700 290C668 390 658 560 670 760C676 860 676 940 666 1040', '#ffb4a8', 1.3, { o: 0.4 });
  // tyre pressure label
  {
    const lab = rrect(660, 576, 124, 206, 9);
    s += shadow(lab, 3, 6, 5, 0.65) + path(lab, lg(660, 576, 784, 782, [[0, '#fbfcfe'], [1, '#cdd3de']]));
    s += path('M660 585Q660 576 669 576H775Q784 576 784 585V612H660Z', '#14171d');
    // tyre seen from the front with its pressure arrow
    s += `<g transform="translate(690 594)" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M-10 -11C-16 -4 -16 5 -11 10H11C16 5 16 -4 10 -11 M-11 10V14 M0 10V14 M11 10V14 M0 -10V1 M0 5v.5"/></g>`;
    s += text(746, 601, 'bar', 22, '#fff', { weight: 700 });
    s += line('M660 646H784M660 680H784M660 714H784M660 748H784', '#8b95a8', 1.4, { cap: 'butt' }) + line('M704 612V748M744 612V748', '#8b95a8', 1.4, { cap: 'butt' });
    s += text(724, 636, 'AV', 17, '#14171d', { weight: 800 }) + text(764, 636, 'AR', 17, '#14171d', { weight: 800 });
    for (const [y, a, b] of [[670, '2.3', '2.1'], [704, '2.5', '2.9'], [738, '2.3', '2.1']]) s += text(724, y, a, 18, '#14171d', { weight: 600 }) + text(764, y, b, 18, '#14171d', { weight: 600 });
    // one passenger, full load, spare
    for (const [y, n] of [[663, 2], [697, 5]]) for (let i = 0; i < n; i++) s += path(circle(668 + (i % 3) * 12, y - 5 + Math.floor(i / 3) * 13, 4), '#14171d');
    s += path(circle(682, 731, 11), 'none', 'stroke="#14171d" stroke-width="4"');
    s += text(722, 772, '205/55 R16', 14, '#14171d', { weight: 700 });
  }

  // ---- the open rear door, seen on its inner side ----
  const door = 'M300 262C360 258 440 278 500 322C536 420 556 560 560 700L556 1070Q552 1112 520 1118L330 1062Q300 1052 298 1020Z';
  s += shadow(door, 26, 24, 22, 0.8);
  s += solid(door, dark(300, 300, 560, 1100, '#3b4250'), { depth: 16, hi: 0.3, grain: 0.6 });
  const glass = 'M318 292C370 292 430 308 478 342C506 410 522 500 528 590L318 570Z';
  s += line(glass, '#06070a', 14) + path(glass, lg(318, 290, 530, 590, [[0, '#2a3752'], [1, '#0b1019']]));
  s += soft('M360 296L410 304L330 560H318V450Z', '#9fb9e4', 4, 0.15);
  const trim = 'M316 612L530 632L530 1062L318 1004Z';
  s += line(trim, '#06070a', 5) + line('M320 640L526 662', '#aab4c8', 3, { o: 0.55 });
  const arm = 'M322 760C380 756 460 772 516 790L510 836C440 820 380 810 326 808Z';
  s += shadow(arm, 3, 14, 9, 0.8) + solid(arm, dark(322, 756, 420, 840, '#596273'), { depth: 14, hi: 0.4, rim: 0.5, grain: 0.5 });
  s += solid(rrect(372, 700, 84, 30, 14), metal(372, 700, 456, 730), { depth: 6, hi: 0.4, cast: [2, 6, 5, 0.7] });
  s += path(ellipse(406, 936, 62, 68), '#0a0b0e') + line(ellipse(406, 936, 62, 68), '#697389', 1.6, { o: 0.55 });
  for (let r = 12; r < 56; r += 11) s += line(ellipse(406, 936, r * 0.9, r), '#4a5262', 3, { dash: '2 7', o: 0.9 });
  // end face: painted edge with latch and child lock
  const edge = 'M500 322C512 318 528 322 536 330C572 430 594 560 598 700L594 1078Q592 1108 560 1118L520 1118Q552 1112 556 1070L560 700C556 560 536 420 500 322Z';
  s += path(edge, lg(520, 320, 600, 1110, [[0, '#d0493d'], [0.4, '#a3271f'], [1, '#4a0c0c']]));
  s += inner(edge, '#000', 6, 4, 5, 0.45) + line('M536 330C572 430 594 560 598 700L594 1078', '#ffd0c8', 2.2, { o: 0.8 });
  s += solid(rrect(559, 680, 28, 76, 9), '#14171d', { depth: 5, hi: 0.3 }) + line('M573 694V742', metal(565, 694, 581, 742), 9) + path(circle(573, 718, 8), '#08090b');
  s += path(circle(568, 794, 9), metal(559, 785, 577, 803)) + path(circle(568, 1044, 9), metal(559, 1035, 577, 1053));
  // child lock: recessed rotary slot and its pictogram
  {
    const cx = 540, cy = 900;
    const plate = rrect(cx - 38, cy - 76, 76, 150, 36);
    s += shadow(plate, 4, 8, 6, 0.7) + solid(plate, dark(cx - 38, cy - 76, cx + 38, cy + 74, '#475061'), { depth: 10, hi: 0.4, rim: 0.6 });
    s += `<g transform="translate(${cx} ${cy - 38})" fill="none" stroke="#f2f5fb" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="-7" cy="-17" r="7" fill="#f2f5fb"/><path d="M-10 -4L-13 12H1L5 24 M-10 0L3 5"/><path d="M9 -10V-15Q9 -22 15 -22Q21 -22 21 -15V-10" stroke-width="3.4"/><rect x="7" y="-10" width="16" height="13" rx="2" fill="#f2f5fb" stroke="none"/></g>`;
    s += path(circle(cx, cy + 30, 28), metal(cx - 28, cy + 2, cx + 28, cy + 58)) + path(circle(cx, cy + 30, 20), '#171a20');
    s += line(`M${cx - 13} ${cy + 39}L${cx + 13} ${cy + 21}`, '#ffbf0f', 8);
  }

  // ---- sill ----
  const sill = 'M-30 1054H736L728 1140H-30Z';
  s += solid(sill, dark(0, 1054, 0, 1140, '#2a2f38'), { depth: 8, hi: 0.3, grain: 0.7 });
  s += line('M-30 1056H734', '#ffb4a8', 1.4, { o: 0.4 });

  // ---- fuel flap, open ----
  {
    const bowl = circle(954, 670, 82);
    s += line(bowl, '#1d0303', 9) + path(bowl, rg(940, 650, 130, [[0, '#2b303a'], [1, '#07080a']])) + inner(bowl, '#000', 8, 20, 10, 0.85);
    s += line(circle(954, 672, 82), '#ffb4a8', 1.6, { o: 0.45 });
    s += shadow(circle(950, 672, 54), 5, 10, 7, 0.85);
    s += solid(circle(950, 672, 54), dark(900, 620, 1000, 725, '#596273'), { depth: 9, hi: 0.45, rim: 0.7 });
    for (let a = 0; a < 360; a += 24) {
      const [x, y] = polar(950, 672, 47, a);
      s += path(circle(x, y, 5), '#08090b');
    }
    s += solid(rrect(912, 657, 76, 30, 12), dark(912, 657, 912, 690, '#697389'), { depth: 6, hi: 0.45, cast: [3, 5, 4, 0.8] });
    s += text(950, 717, 'E10', 17, '#aab4c8', { weight: 800, spacing: 1 });
    const flap = 'M1040 592C1070 576 1104 588 1116 620C1126 660 1122 706 1104 736C1084 758 1056 752 1040 736C1052 690 1052 640 1040 592Z';
    s += shadow(flap, 8, 16, 10, 0.7);
    s += solid(flap, lg(1040, 590, 1120, 750, [[0, '#c33a30'], [0.5, '#86201b'], [1, '#420b0a']]), { depth: 10, hi: 0.4, hiColor: '#ffd9d2', rim: 0.7 });
    s += line('M1040 620L1024 628M1040 708L1024 700', '#14171d', 10);
  }

  // ---- arch and rear wheel ----
  const cx = 960, cy = 1100;
  s += path('M726 1140L734 1112C738 980 830 868 962 868C1090 868 1180 990 1182 1130Z', '#050607');
  s += line('M728 1140L736 1108C742 980 832 858 962 858C1096 858 1190 988 1192 1140', '#15171c', 26) + line('M722 1108C730 970 828 846 962 846C1100 846 1202 980 1206 1130', '#ffb4a8', 1.6, { o: 0.5 });
  s += shadow(circle(cx, cy, 225), 10, 10, 16, 0.7);
  s += path(circle(cx, cy, 225), rg(cx - 60, cy - 90, 330, [[0, '#313742'], [0.6, '#1a1d24'], [1, '#08090b']]));
  s += line(circle(cx, cy, 222), '#06070a', 7) + line(arc(cx, cy, 218, 175, 290), '#8b95a8', 2, { o: 0.55 });
  for (const [r, o] of [[206, 0.5], [164, 0.45], [150, 0.3]]) s += line(circle(cx, cy + 2, r), '#000', 3, { o: 0.8 }) + line(circle(cx, cy, r), '#8b95a8', 1, { o });
  // moulded lettering around the sidewall
  const around = (t, mid, r, size, color, weight = 700) => {
    const step = ((size * 0.68) / r) * (180 / Math.PI);
    return [...t].map((ch, i) => {
      const a = mid + (i - (t.length - 1) / 2) * step;
      const [x, y] = polar(cx, cy, r - size * 0.36, a);
      return text(0, 0, ch, size, color, { weight, tf: `translate(${f(x)} ${f(y)}) rotate(${f(a + 90)})` });
    }).join('');
  };
  s += around('205/55 R16 91V', 270, 200, 29, '#e3e8f2', 800);
  s += around('TUBELESS', 196, 196, 20, '#8b95a8') + around('DOT 2524', 345, 196, 20, '#8b95a8');
  s += around('MAX 3.5 bar', 90, 200, 20, '#8b95a8');
  // alloy
  s += path(circle(cx, cy, 142), metal(cx - 130, cy - 130, cx + 130, cy + 130)) + path(circle(cx, cy, 128), '#0b0d11');
  s += path(circle(cx, cy, 100), '#20242c') + line(circle(cx, cy, 92), '#4a5262', 6, { o: 0.7 });
  s += solid(`M${cx - 96} ${cy - 44}Q${cx - 130} ${cy - 10} ${cx - 96} ${cy + 40}L${cx - 66} ${cy + 24}Q${cx - 76} ${cy} ${cx - 66} ${cy - 26}Z`, '#8e201b', { depth: 6 });
  for (let i = 0; i < 5; i++) {
    const spoke = `M${cx - 20} ${cy - 30}C${cx - 18} ${cy - 80} ${cx - 24} ${cy - 108} ${cx - 46} ${cy - 130}Q${cx} ${cy - 142} ${cx + 46} ${cy - 130}C${cx + 24} ${cy - 108} ${cx + 18} ${cy - 80} ${cx + 20} ${cy - 30}Z`;
    s += `<g transform="rotate(${i * 72 + 12} ${cx} ${cy})">${path(spoke, metal(cx - 40, cy - 140, cx + 40, cy - 30))}${line(`M${cx - 20} ${cy - 30}C${cx - 18} ${cy - 80} ${cx - 24} ${cy - 108} ${cx - 46} ${cy - 130}`, '#eef2f9', 2.4, { o: 0.8 })}${line(`M${cx + 20} ${cy - 30}C${cx + 18} ${cy - 80} ${cx + 24} ${cy - 108} ${cx + 46} ${cy - 130}`, '#14171d', 3)}${line(`M${cx} ${cy - 56}V${cy - 122}`, '#aab4c8', 8, { o: 0.45, blur: 3 })}</g>`;
  }
  s += solid(circle(cx, cy, 46), metal(cx - 45, cy - 45, cx + 45, cy + 45), { depth: 10, hi: 0.4, rim: 0.6 });
  for (let i = 0; i < 5; i++) {
    const [x, y] = polar(cx, cy, 28, i * 72 + 48);
    s += path(circle(x, y, 7), '#14171d');
  }
  s += path(circle(cx, cy, 13), '#2a2f39');

  // ---- magnified tread: the wear indicator ----
  {
    const mx = 255, my = 1285, r = 150;
    s += line(`M${mx + r - 4} ${my - 20}C520 1210 640 1240 752 1190`, '#aab4c8', 2.4, { o: 0.8 }) + path(circle(752, 1190, 7), '#f5f6f7');
    s += shadow(circle(mx, my, r + 8), 6, 16, 14, 0.85);
    const c = circle(mx, my, r);
    let t = path(c, '#08090b');
    // four ribs of rubber with deep grooves between them
    for (const x of [mx - 176, mx - 86, mx + 30, mx + 120]) {
      const rib = `M${x} ${my - 170}H${x + 66}V${my + 170}H${x}Z`;
      t += solid(rib, lg(x, 0, x + 66, 0, [[0, '#596273'], [0.3, '#363d4a'], [1, '#1a1d24']]), { depth: 10, hi: 0.4, lo: 0.7, grain: 0.9 });
      for (let y = my - 150; y < my + 160; y += 46) t += line(`M${x} ${y}L${x + 30} ${y + 16}`, '#06070a', 6);
    }
    // the raised bar across the central groove
    const bar = rrect(mx - 21, my - 24, 52, 48, 3);
    t += solid(bar, lg(0, my - 22, 0, my + 22, [[0, '#8892a6'], [1, '#3f4655']]), { depth: 9, hi: 0.5, rim: 0.7, grain: 0.9 });
    for (const gx of [mx - 110, mx - 20, mx + 34, mx + 96]) t += line(`M${gx} ${my - 165}V${my - 30}M${gx} ${my + 30}V${my + 165}`, '#7d889d', 1.6, { o: 0.35 });
    s += clipped(c, t) + inner(c, '#000', 10, 18, 16, 0.6);
    s += line(circle(mx, my, r + 4), metal(mx - r, my - r, mx + r, my + r), 8);
  }

  s += grain(body, 0.12, 0.8);
  return k.document(s, { top: 110, bottom: 24, left: 14, right: 14 });
}
