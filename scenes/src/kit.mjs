// Shared drawing kit: materials, soft shadows, bevels, grain, symbols.
export const W = 1200;
export const H = 1500;
export const BG = '#0E1013';

export const f = (n) => +n.toFixed(2);

export function createCtx() {
  const defs = [];
  const cache = new Map();
  let n = 0;
  const add = (key, make) => {
    if (cache.has(key)) return cache.get(key);
    const id = `d${++n}`;
    defs.push(make(id));
    cache.set(key, id);
    return id;
  };
  const stops = (list) =>
    list.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');

  const k = {
    defs,
    add,
    lg(x1, y1, x2, y2, list) {
      const s = stops(list);
      return `url(#${add(`lg${x1},${y1},${x2},${y2}${s}`, (id) =>
        `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}">${s}</linearGradient>`)})`;
    },
    rg(cx, cy, r, list, { sx = 1, sy = 1, fx = 0, fy = 0, rot = 0 } = {}) {
      const s = stops(list);
      return `url(#${add(`rg${cx},${cy},${r},${sx},${sy},${fx},${fy},${rot}${s}`, (id) =>
        `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${f(r)}" fx="${f(fx)}" fy="${f(fy)}" gradientTransform="translate(${f(cx)} ${f(cy)}) rotate(${rot}) scale(${sx} ${sy})">${s}</radialGradient>`)})`;
    },
    blur(s) {
      return `url(#${add(`blur${s}`, (id) =>
        `<filter id="${id}" filterUnits="userSpaceOnUse" x="-200" y="-200" width="1600" height="1900" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${s}"/></filter>`)})`;
    },
    clip(d, rule) {
      return `url(#${add(`clip${d}${rule}`, (id) =>
        `<clipPath id="${id}"><path d="${d}"${rule ? ` clip-rule="${rule}"` : ''}/></clipPath>`)})`;
    },
    clipped(d, body, rule) {
      return `<g clip-path="${k.clip(d, rule)}">${body}</g>`;
    },
    path(d, fill, extra = '') {
      return `<path d="${d}" fill="${fill}" ${extra}/>`;
    },
    line(d, color, w = 1.5, { o = 1, blur = 0, cap = 'round', dash = '' } = {}) {
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="${cap}" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}${blur ? ` filter="${k.blur(blur)}"` : ''}/>`;
    },
    soft(d, fill, blur, o = 1) {
      return `<path d="${d}" fill="${fill}" fill-opacity="${o}" filter="${k.blur(blur)}"/>`;
    },
    // Cast shadow of a shape.
    shadow(d, dx = 6, dy = 10, blur = 10, o = 0.6) {
      return `<g transform="translate(${dx} ${dy})">${k.soft(d, '#000', blur, o)}</g>`;
    },
    // Soft edge light or shade inside a shape; (dx,dy) is the direction the light or shade comes from.
    inner(d, color, dx, dy, blur, o) {
      const hole = `M-300 -300H1500V1800H-300Z ${d}`;
      return k.clipped(d,
        `<g transform="translate(${f(-dx)} ${f(-dy)})" opacity="${o}"><g filter="${k.blur(blur)}"><path d="${hole}" fill="${color}" fill-rule="evenodd"/></g></g>`);
    },
    // A volume: cast shadow, base, form shadow (bottom right), light (top left), rim line, grain.
    solid(d, fill, {
      depth = 10, hi = 0.22, lo = 0.6, blur = null, cast = null, grain = 0, rim = 0.0, hiColor = '#dfe6f2',
    } = {}) {
      const b = blur ?? depth * 0.7;
      let out = '';
      if (cast) out += k.shadow(d, ...cast);
      out += k.path(d, fill);
      if (lo) out += k.inner(d, '#000', depth * 0.8, depth, b, lo);
      if (hi) out += k.inner(d, hiColor, -depth * 0.45, -depth * 0.6, b * 0.6, hi);
      if (grain) out += k.grain(d, grain);
      if (rim) out += k.inner(d, hiColor, -1.2, -1.6, 0.6, rim);
      return out;
    },
    grain(d, o = 0.2, scale = 0.55) {
      const id = add(`grain${scale}`, (id) =>
        `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="1200" height="1500" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${scale}" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.6 0 0 0 -1.25"/></filter>`);
      const dark = add(`grainD${scale}`, (id) =>
        `<filter id="${id}" filterUnits="userSpaceOnUse" x="0" y="0" width="1200" height="1500" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${scale}" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.6 0 0 0 1.25"/></filter>`);
      return k.clipped(d,
        `<rect width="1200" height="1500" filter="url(#${id})" opacity="${o * 0.2}"/><rect width="1200" height="1500" filter="url(#${dark})" opacity="${o * 0.55}"/>`);
    },
    text(x, y, s, size, color, { anchor = 'middle', weight = 600, spacing = 0, o = 1, tf = '' } = {}) {
      return `<text x="${f(x)}" y="${f(y)}" font-family="Inter, -apple-system, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" letter-spacing="${spacing}" text-anchor="${anchor}" fill="${color}" fill-opacity="${o}"${tf ? ` transform="${tf}"` : ''}>${s}</text>`;
    },
    // Everything inside `body` fades to the app background at the four edges.
    document(body, { left = 46, right = 46, top = 110, bottom = 60 } = {}) {
      const fade = 40;
      const mask = `<mask id="edge" maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="1500"><rect x="${left}" y="${top}" width="${1200 - left - right}" height="${1500 - top - bottom}" rx="60" fill="#fff" filter="${k.blur(fade * 0.6)}"/></mask>`;
      const frame = `M0 0H1200V1500H0Z M3 3V1497H1197V3Z`;
      return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500"><defs>${defs.join('')}${mask}</defs><rect width="1200" height="1500" fill="${BG}"/><g mask="url(#edge)">${body}</g><path d="${frame}" fill="${BG}" fill-rule="evenodd"/></svg>`;
    },
  };
  return k;
}

export const circle = (cx, cy, r) =>
  `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;
export const ellipse = (cx, cy, rx, ry) =>
  `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0Z`;
export const rrect = (x, y, w, h, r) =>
  `M${f(x + r)} ${f(y)}H${f(x + w - r)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + r)}V${f(y + h - r)}Q${f(x + w)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)}H${f(x + r)}Q${f(x)} ${f(y + h)} ${f(x)} ${f(y + h - r)}V${f(y + r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Z`;
export const arc = (cx, cy, r, a0, a1) => {
  const p = (a) => [f(cx + r * Math.cos((a * Math.PI) / 180)), f(cy + r * Math.sin((a * Math.PI) / 180))];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M${x0} ${y0}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${x1} ${y1}`;
};
export const polar = (cx, cy, r, a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];

// Mirror an absolute path (M L C Q Z only) around x = axis.
export const mirrorX = (d, axis = 600) => {
  let i = 0;
  return d.replace(/[A-Za-z]|-?\d*\.?\d+/g, (t) => {
    if (/[A-Za-z]/.test(t)) { i = 0; return t; }
    const v = i++ % 2 === 0 ? f(2 * axis - +t) : t;
    return ` ${v}`;
  });
};

// Symbols after ISO 2575, drawn in a 100 x 70 box centred on (0,0).
const SYM = {
  lowBeam: 'F M2 -28C24 -28 44 -16 44 0C44 16 24 28 2 28C-4 14 -6 -14 2 -28Z M-14 -24L-44 -12 M-14 -8L-44 4 M-14 8L-44 20 M-14 24L-44 36',
  highBeam: 'M2 -28C24 -28 44 -16 44 0C44 16 24 28 2 28C-4 14 -6 -14 2 -28Z M-14 -22H-44 M-14 -7H-44 M-14 8H-44 M-14 23H-44',
  position: 'M-4 -16C-24 -16 -30 16 -4 16Z M4 -16C24 -16 30 16 4 16Z M-30 0H-44 M-27 -13L-40 -22 M-27 13L-40 22 M30 0H44 M27 -13L40 -22 M27 13L40 22',
  // windscreen wiper and washer
  wiper: 'M-44 -12Q0 -36 44 -12L22 20Q0 10 -22 20Z M0 30L20 -20',
  washer: 'M-44 -10Q0 -34 44 -10L24 22Q0 12 -24 22Z M0 16C-4 0 -12 -8 -20 -10 M0 16V-12 M0 16C4 0 12 -8 20 -10',
  fuel: 'M-28 32V-28Q-28 -34 -22 -34H6Q12 -34 12 -28V32 M-34 32H18 M-20 -24H4V-8H-20Z M12 -6H20Q26 -6 26 2V18Q26 26 31 26Q36 26 36 18V-14L24 -28',
};
export function symbol(name, x, y, size, color, sw = 6) {
  let d = SYM[name];
  const s = size / 100;
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="${d.replace(/^F /, '')}"/></g>`;
}
// Horn (ISO 2575 D.01): a flared trumpet with its coiled tube.
export function horn(x, y, size, color, o = 1) {
  const s = size / 100;
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" opacity="${o}" fill="none" stroke="${color}" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"><path d="M-46 -26C-36 -12 -18 -7 2 -7H34Q46 -7 46 5Q46 17 34 17H6Q-2 17 -2 10Q-2 3 6 3H30 M-46 26C-36 12 -22 8 -8 7 M-46 -26V26"/></g>`;
}
