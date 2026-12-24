// The hatchback shared by the front and rear scenes: 1.79 m x 1.46 m, seen with a long lens.
import { circle, ellipse, rrect, mirrorX, f } from './kit.mjs';

export const G = 1270; // ground
export const TOP = 357; // roof
export const BELT = 704;

// A closed, symmetric outline from its left half (top centre to bottom centre), cubic segments.
export const sym = (start, curves) => {
  let d = `M${start[0]} ${start[1]}`;
  const pts = [start];
  for (const c of curves) { d += `C${c.join(' ')}`; pts.push([c[4], c[5]]); }
  for (let i = curves.length - 1; i >= 0; i--) {
    const c = curves[i];
    const p = pts[i];
    d += `C${1200 - c[2]} ${c[3]} ${1200 - c[0]} ${c[1]} ${1200 - p[0]} ${p[1]}`;
  }
  return `${d}Z`;
};
export const both = (d) => [d, mirrorX(d)];

export const BODY = sym([600, 357], [
  [480, 357, 340, 361, 284, 375],
  [262, 382, 250, 390, 240, 404],
  [206, 476, 160, 600, 122, 690],
  [86, 712, 54, 762, 45, 836],
  [36, 920, 38, 1040, 48, 1130],
  [52, 1176, 70, 1194, 118, 1196],
  [280, 1204, 450, 1206, 600, 1206],
]);

export function backdrop(k) {
  const { path, lg, rg, soft } = k;
  let s = path('M0 0H1200V1500H0Z', rg(520, 640, 800, [[0, '#2b3547'], [0.55, '#1a202b'], [1, '#0E1013']]));
  s += path('M0 1200H1200V1500H0Z', lg(0, 1200, 0, 1500, [[0, '#0b0d11'], [0.3, '#181d26'], [1, '#0E1013']]));
  s += soft(ellipse(600, 1272, 570, 30), '#000', 16, 0.95);
  return s;
}

export function tyres(k) {
  const { path, lg, line, inner, soft } = k;
  let s = '';
  for (const x of [66, 1000]) {
    const t = `M${x} 1060H${x + 134}V1244Q${x + 134} 1270 ${x + 108} 1271H${x + 26}Q${x} 1270 ${x} 1244Z`;
    s += path(t, lg(x, 0, x + 134, 0, [[0, '#0a0b0d'], [0.14, '#2b3039'], [0.5, '#17191f'], [0.88, '#14161b'], [1, '#08090b']]));
    for (let i = 1; i < 5; i++) {
      const gx = x + i * 27;
      s += line(`M${gx} 1150V1270`, '#000', i === 2 || i === 3 ? 6 : 4, { o: 0.9, cap: 'butt' }) + line(`M${gx + 3.5} 1196V1266`, '#8791a6', 1, { o: 0.45 });
    }
    s += inner(t, '#000', 0, 34, 14, 0.9);
    s += soft(ellipse(x + 67, 1271, 74, 5), '#000', 3);
  }
  // dark underbody between the wheels
  s += path('M190 1180H1010L990 1216H210Z', '#06070a');
  return s;
}

export function paintBase(k) {
  return k.path(BODY, k.lg(200, 360, 620, 1200, [[0, '#a52a22'], [0.3, '#8c1e19'], [0.62, '#6d1512'], [0.82, '#520e0d'], [1, '#2d0707']]));
}

// Door mirrors on their stalks at the beltline. `back` shows the glass, as seen from behind.
export function mirrors(k, back = false) {
  const { lg, solid, line, shadow, path, inner } = k;
  let s = '';
  for (const side of [-1, 1]) {
    const m = (d) => (side < 0 ? d : mirrorX(d));
    const X = (x) => (side < 0 ? x : 1200 - x);
    const stalk = m('M70 676C100 682 130 678 156 668L168 700C140 712 100 714 72 702Z');
    s += solid(stalk, '#14161b', { depth: 5, hi: 0.35 });
    const shell = m('M30 626C46 610 100 608 122 618C136 628 138 670 126 684C104 694 56 694 36 684C20 670 18 640 30 626Z');
    s += shadow(shell, 6, 12, 9, 0.55);
    s += solid(shell, lg(X(30), 612, X(90), 696, [[0, side < 0 ? '#c03a30' : '#8f241e'], [0.5, '#7d1b16'], [1, '#2c0707']]), { depth: 12, hi: 0.35, hiColor: '#ffd9d2' });
    if (back) {
      const glass = m('M36 630C52 619 100 618 116 625C127 634 128 667 118 677C100 684 58 684 42 677C30 666 28 642 36 630Z');
      s += path(glass, lg(X(30), 615, X(120), 690, [[0, '#5a6c8c'], [0.45, '#1b2434'], [1, '#2f3b52']]), 'stroke="#08090b" stroke-width="5"');
    } else {
      s += path(m('M24 664C44 674 104 674 132 664C132 674 130 680 126 684C104 694 56 694 36 684C28 678 25 672 24 664Z'), '#15171c');
    }
    s += line(m('M38 619C58 611 98 610 116 615'), '#ffe1dc', 1.8, { o: side < 0 ? 0.8 : 0.35 });
  }
  return s;
}

// Rim light along the silhouette.
export function edges(k) {
  const { line, lg, soft, ellipse: _ } = k;
  let s = '';
  s += line('M240 404C206 476 160 600 122 690', '#ffd0c8', 2, { o: 0.75 });
  s += line('M960 404C994 476 1040 600 1078 690', '#d98d86', 1.5, { o: 0.4 });
  s += line('M122 690C86 712 54 762 45 836C36 920 38 1040 48 1130', lg(0, 690, 0, 1140, [[0, '#ffc2b8', 0.8], [1, '#ffc2b8', 0.08]]), 2);
  s += line('M1078 690C1114 712 1146 762 1155 836C1164 920 1162 1040 1152 1130', lg(0, 690, 0, 1140, [[0, '#9fb3da', 0.65], [1, '#9fb3da', 0.08]]), 1.7);
  return s;
}

export function plate(k, x, y, w = 340, h = 74) {
  const { path, lg, solid, shadow, line, text, clipped } = k;
  let s = shadow(rrect(x - 6, y - 6, w + 12, h + 12, 10), 3, 9, 7, 0.7);
  s += solid(rrect(x - 6, y - 6, w + 12, h + 12, 10), '#111318', { depth: 5, hi: 0.35 });
  const p = rrect(x, y, w, h, 6);
  s += path(p, lg(x, y, x + 60, y + h, [[0, '#fdfefe'], [0.6, '#e8ebf0'], [1, '#c9ced8']]));
  const b = 37;
  s += clipped(p, path(`M${x} ${y}H${x + b}V${y + h}H${x}Z M${x + w - b} ${y}H${x + w}V${y + h}H${x + w - b}Z`, '#1d47b0'));
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    s += path(circle(x + b / 2 + 10 * Math.cos(a), y + 22 + 10 * Math.sin(a), 1.6), '#ffd21f');
  }
  s += text(x + b / 2, y + h - 12, 'F', 23, '#fff', { weight: 700 });
  s += path(`M${x + w - 31} ${y + 13}q12 -8 24 0v17q-12 9 -24 0Z`, '#e9eefb');
  s += text(x + w - b / 2, y + h - 12, '75', 21, '#fff', { weight: 700 });
  s += text(x + w / 2, y + h / 2 + 15, 'AA-123-AA', 42, '#0d0f14', { weight: 700, spacing: 0.2 });
  s += line(p, '#2a2f39', 1.5);
  return s;
}
