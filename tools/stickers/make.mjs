import { Resvg } from '@resvg/resvg-js';import fs from 'fs';
import { bend, reseed, rnd } from './letters.mjs';import { T, TICK } from './things.mjs';
/** Colours of the letters: top, bottom, dark side, edge around them. */
export const INKS = {
  pink: ['#ff5fa2', '#f0257a', '#a80d52', null], hot: ['#ff4f9a', '#e01c86', '#6a1b9a', '#ffd23f'], red: ['#ff5a45', '#e3202e', '#8f0d1c', '#ffd34d'], cherry: ['#ff4b5c', '#d4142f', '#7d0a1e', null],
  orange: ['#ffa21f', '#f7681a', '#b53a06', '#fff0a8'], gold: ['#ffe04a', '#ffae14', '#b8600a', '#7a2c0a'], sun: ['#fff06a', '#ffcf1f', '#e0850a', '#4b1a86'], lime: ['#b6e83a', '#5cba1f', '#24701a', null],
  green: ['#3ed17c', '#12a150', '#0a6231', '#e9ffb8'], sea: ['#3ddfd0', '#0fa7a8', '#0a5f73', null], sky: ['#59cdff', '#1b9af0', '#0a56a8', null], blue: ['#3f8dff', '#1b4fd6', '#0d2a7d', '#c9f0ff'],
  navy: ['#3c5bd0', '#1d2f8f', '#0c1650', null], grape: ['#b06bff', '#7a2fe0', '#43118f', null], plum: ['#8a3fd1', '#5a1c9c', '#2f0b5c', '#ffb3e0'], choco: ['#b8662d', '#7d3a12', '#451c05', '#ffe3a8'], cream: ['#ffffff', '#fff0d6', '#c9713a', null], white: ['#ffffff', '#e8f4ff', '#1b6fc0', null], rose: ['#ff94ba', '#ff5a92', '#c91f5f', null],
};
const TICKS = { hearts: ['heart', ['#ff4f7d', '#ff9dbd', '#ff2d55']], stars: ['star', ['#ffc21c', '#ff8a1c', '#ffd95a']], dots: ['dot', ['#57c4ff', '#ffc21c', '#ff5f8f', '#4fcf7f']], bits: ['bit', ['#57c4ff', '#ffc21c', '#ff5f8f', '#4fcf7f', '#a86bff']], sparks: ['spark', ['#ffc21c', '#ffe27a', '#ff9d1c']], ice: ['spark', ['#6fd3ff', '#a8e6ff', '#3fb4f5']], leaves: ['leaf', ['#4fcf7f', '#2ba75a', '#a5dc4a']], flowers: ['flower', ['#ff6fa8', '#ff9d1c', '#57c4ff', '#a86bff']] };
let g = 0;
function words(line, y) {
  const b = bend({ ...line, y });
  const [top, low, dark, rim] = INKS[line.c];
  const i = 'g' + g++, all = b.d.join('');
  const depth = line.deep ?? 7, k = line.rim === null ? null : line.rim ?? rim;
  let s = '', under = '';
  if (k) under += `<path d="${all}" fill="${k}" stroke="${k}" stroke-width="${line.rw ?? 22}" stroke-linejoin="round" transform="translate(${depth / 2} ${depth / 2})"/>`;
  for (let j = depth; j > 0; j -= 1) s += `<path d="${all}" fill="${dark}" transform="translate(${j * 0.7} ${j})"/>`;
  s += `<linearGradient id="${i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y}" y2="${y + b.h}"><stop offset=".15" stop-color="${top}"/><stop offset=".9" stop-color="${low}"/></linearGradient><path d="${all}" fill="url(#${i})"/>`;
  // A soft shine along the upper left of every letter, and little dashes in some lines.
  s += `<clipPath id="${i}c"><path d="${all}"/></clipPath><mask id="${i}m" maskUnits="userSpaceOnUse" x="-60" y="-60" width="620" height="900"><path d="${all}" fill="#fff"/><path d="${all}" fill="#000" transform="translate(4 5)"/></mask><path d="${all}" fill="#fff" opacity="${line.c === 'white' || line.c === 'cream' ? 0 : 0.5}" mask="url(#${i}m)"/>`;
  if (line.dots) s += `<g clip-path="url(#${i}c)"><path d="${all}" fill="none" stroke="${line.dots}" stroke-width="19" stroke-dasharray="0.1 17" stroke-linecap="butt" opacity="0"/></g>` + b.boxes.map(([x0, y0, x1, y1]) => { let o = ''; for (let yy = y0 + 9; yy < y1 - 4; yy += 13) for (let xx = x0 + 6; xx < x1; xx += 13) o += `<circle cx="${xx.toFixed(1)}" cy="${yy.toFixed(1)}" r="2.700"/>`; return `<g fill="${line.dots}" opacity=".6" clip-path="url(#${i}c)">${o}</g>`; }).join('');
  if (line.half) s += `<g clip-path="url(#${i}c)"><path d="M-20 ${y + b.h * 0.56}Q120 ${y + b.h * 0.44} 240 ${y + b.h * 0.56}T500 ${y + b.h * 0.54}V900H-20Z" fill="${line.half}" opacity=".55"/></g>`;
  return { s, under, all, ...b };
}
const draw = (d, x, y, w, turn = 0, opts) => `<g transform="translate(${x} ${y}) rotate(${turn} ${w / 2} ${w / 2}) scale(${w / 200})">${d.startsWith('img:') ? `<image href="${img(d.slice(4))}" width="200" height="200"/>` : T[d](opts)}</g>`;
const img = (n) => `data:image/png;base64,${fs.readFileSync(new URL(`./base/${n}.png`, import.meta.url)).toString('base64')}`;

/** rows: words or drawings from top to bottom. side: drawings placed freely. */
export function sticker(name, { rows, side = [], ticks, n = 12, plate, pw = 46, gap = 6, turn = 0, tail }) {
  reseed(name);
  let y = 0, front = '', under = '', behind = '';
  const boxes = [], outlines = [];
  rows.forEach((row, i) => {
    if (i) y += row.gap ?? gap;
    if (row.d) {
      const w = row.w ?? 200, x = (row.x ?? 240) - w / 2;
      const s = draw(row.d, x, y, w, row.turn, row.o);
      row.back ? (behind += s) : (front += s);
      if (!row.back) boxes.push([x, y, x + w, y + w * (row.k ?? 1)]);
      y += w * (row.k ?? 1);
    } else {
      const b = words(row, y);
      under += b.under; front += b.s; outlines.push(b.all); boxes.push(...b.boxes);
      y += b.h + 7;
    }
  });
  const back = side.filter((s) => s.back).map((s) => draw(s.d, s.x, s.y, s.w, s.turn, s.o)).join(''), over = side.filter((s) => !s.back).map((s) => draw(s.d, s.x, s.y, s.w, s.turn, s.o)).join('');
  side.forEach((s) => boxes.push([s.x, s.y, s.x + s.w, s.y + s.w]));
  const X0 = Math.min(...boxes.map((b) => b[0])), X1 = Math.max(...boxes.map((b) => b[2])), Y1 = Math.max(...boxes.map((b) => b[3])), Y0 = Math.min(...boxes.map((b) => b[1]));
  let bits = '';
  if (ticks) {
    const [shape, colours] = TICKS[ticks], put = [], pad = plate ? 6 : 15;
    for (let t = 0; t < 900 && put.length < n; t++) {
      const x = X0 - 22 + rnd() * (X1 - X0 + 44), yy = Y0 - 20 + rnd() * (Y1 - Y0 + 40);
      const away = Math.min(...boxes.map((b) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - yy, 0, yy - b[3]))));
      if (away < pad || away > 25 || put.some(([a, c]) => Math.hypot(a - x, c - yy) < 42)) continue;
      put.push([x, yy]);
      bits += `<g transform="translate(${x.toFixed(1)} ${yy.toFixed(1)}) rotate(${Math.round(rnd() * 60 - 30)}) scale(${(0.75 + rnd() * 0.55).toFixed(2)})">${TICK[shape](colours[put.length % colours.length])}</g>`;
    }
  }
  let base = '';
  if (plate) base = `<g fill="${plate}" stroke="${plate}" stroke-width="${pw}" stroke-linejoin="round">${outlines.map((d) => `<path d="${d}"/>`).join('')}${outlines.length > 1 ? `<rect x="${X0 + 40}" y="${Y0 + 30}" width="${X1 - X0 - 80}" height="${Y1 - Y0 - 60}" rx="80"/>` : ''}${tail ? `<path d="M${X0 + 60} ${Y1 - 20}L${X0 + 30} ${Y1 + 44} ${X0 + 130} ${Y1 - 4}Z" stroke-width="14"/>` : ''}</g>`;
  const m = 60, W = X1 - X0 + 2 * m, Hh = Y1 - Y0 + 2 * m + (tail ? 30 : 0), size = Math.max(W, Hh);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X0 - m - (size - W) / 2} ${Y0 - m - (size - Hh) / 2} ${size} ${size}"><g transform="rotate(${turn} ${(X0 + X1) / 2} ${(Y0 + Y1) / 2})">${base}${behind}${back}${under}${bits}${front}${over}</g></svg>`;
  fs.writeFileSync(new URL(`./${process.env.PNG ?? "png"}/${name}.png`, import.meta.url), new Resvg(svg, { fitTo: { mode: 'width', value: 900 }, font: { loadSystemFonts: false } }).render().asPng());
}
if (process.argv[2]) {
  const { ART } = await import('./' + process.argv[2]);
  fs.mkdirSync(new URL('./png', import.meta.url), { recursive: true });
  const only = process.argv.slice(3), list = Object.entries(ART).filter(([k]) => !only.length || only.some((o) => k.startsWith(o)));
  for (const [name, spec] of list) try { sticker(name, spec); } catch (e) { console.log(name, e.message); process.exitCode = 1; }
  console.log(list.length, 'drawn');
}
