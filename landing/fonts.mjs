// B612 and B612 Mono, served by the site itself (SIL OFL 1.1, landing/fonts/OFL.txt).
// "optional": a font that is not there in time is left for the next visit, so text never
// reflows. The preloads make that the rare case.
export const FONTS = [
  ['B612', 400, 'b612-400.woff2'],
  ['B612', 700, 'b612-700.woff2'],
  ['B612 Mono', 400, 'b612-mono-400.woff2'],
  ['B612 Mono', 700, 'b612-mono-700.woff2'],
];

/** Preloads and @font-face rules for the families a page uses on its first screen. */
export function fontHead(base, families = ['B612', 'B612 Mono']) {
  const used = FONTS.filter(([family]) => families.includes(family));
  return used.map(([, , file]) => `<link rel="preload" href="${base}${file}" as="font" type="font/woff2" crossorigin>`).join('\n')
    + `\n<style>${used.map(([family, weight, file]) => `@font-face{font-family:"${family}";font-weight:${weight};font-display:optional;src:url(${base}${file}) format("woff2")}`).join('')}</style>`;
}
