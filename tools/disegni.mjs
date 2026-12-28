// Pezzi per disegnare gli oggetti del negozio in SVG (li usano cornici.mjs e podi-sfondi.mjs)
export const n = x => +x.toFixed(1);
export const ring = (r, w, c, x = '') => `<circle r='${r}' fill='none' stroke='${c}' stroke-width='${w}' ${x}/>`;
export const def = (id, x) => `<g id='${id}'>${x}</g>`, D = (...x) => `<defs>${x.join('')}</defs>`;
export const p = (d, c, x = '') => `<path d='${d}' fill='${c}' ${x}/>`, c = (x, y, r, f, z = '') => `<circle cx='${x}' cy='${y}' r='${r}' fill='${f}' ${z}/>`;
export const a = (t, x) => `<g transform='${t}'>${x}</g>`, orlo = (k, w) => `stroke='${k}' stroke-width='${w}' stroke-linejoin='round' stroke-linecap='round'`;
export const CUORE = 'M0 7C-9 1-9-7-4-7-1-7 0-4 0-3 0-4 1-7 4-7 9-7 9 1 0 7Z', FOGLIA = 'M0 9C-7 4-7-4 0-10 7-4 7 4 0 9Z', STELLA = 'M0-7 1.9-2.3 7-2.1 3 1.1 4.3 6 0 3.2-4.3 6-3 1.1-7-2.1-1.9-2.3Z', FIAMMA = 'M-8 8C-10-1-3-3-3-14 3-9 3-5 4-3 6-5 6-7 6-9 10-3 10 3 7 8Z';
export const nuvo = f => p('M-13 6a6 6 0 0 1 1-12 8 8 0 0 1 14-3 7 7 0 0 1 10 6 5 5 0 0 1-1 9Z', f);
export const fiore = (f, g, r = 4.6) => [0, 72, 144, 216, 288].map(q => a(`rotate(${q})`, `<ellipse cy='-${r}' rx='${n(r * .72)}' ry='${r}' fill='${f}'/>`)).join('') + c(0, 0, n(r * .5), g);
export const q = s => encodeURIComponent(s).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%2C/g, ',').replace(/%3B/g, ';').replace(/%27/g, "'");
export const stringi = s => s.replace(/(\d\.\d*?[1-9])0+(?=\D)/g, '$1').replace(/(\d)\.0+(?=\D)/g, '$1').replace(/\s+\/>/g, '/>');
