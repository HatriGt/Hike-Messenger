// Bends open-licence fonts into chunky hand lettering.
import opentype from 'opentype.js';
import fs from 'fs';
const fonts = {};
const fontOf = (name) => (fonts[name] ??= opentype.parse(new Uint8Array(fs.readFileSync(new URL(`./fonts/${name}.ttf`, import.meta.url))).buffer));
export const FONT = { guy: 'LuckiestGuy-Regular', chewy: 'Chewy-Regular', lilita: 'LilitaOne-Regular', bang: 'Bangers-Regular', pac: 'Pacifico-Regular', titan: 'TitanOne-Regular', gal: 'Galindo-Regular', bub: 'BubblegumSans-Regular', boo: 'Boogaloo-Regular', lob: 'Lobster-Regular', knew: 'Knewave-Regular', brush: 'CaveatBrush-Regular', spicy: 'SpicyRice-Regular', ranch: 'Ranchers-Regular', mogra: 'Mogra-Regular', shri: 'Shrikhand-Regular', oleo: 'OleoScript-Bold', chela: 'ChelaOne-Regular', gochi: 'GochiHand-Regular', snig: 'Sniglet-ExtraBold', slack: 'Slackey-Regular', kav: 'Kavoon-Regular' };
const SCRIPT = new Set(['pac', 'lob', 'oleo', 'knew', 'kav']);
let seed = 1;
export const reseed = (text) => { seed = [...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7); };
export const rnd = () => { seed = (seed * 1664525 + 1013904223) | 0; return ((seed >>> 8) & 0xffff) / 0xffff; };

const WARP = {
  none: (u, v) => v,
  arch: (u, v, a) => v - a * Math.sin(Math.PI * u) + a * 0.5,
  smile: (u, v, a) => v + a * Math.sin(Math.PI * u) - a * 0.5,
  bulge: (u, v, a) => 0.5 + (v - 0.5) * (1 - a * 0.6 + a * 1.1 * Math.sin(Math.PI * u)),
  pinch: (u, v, a) => 0.5 + (v - 0.5) * (1 + a * 0.5 - a * Math.sin(Math.PI * u)),
  fan: (u, v, a) => 1 - (1 - v) * (1 - a * 0.4 + a * Math.sin(Math.PI * u)),
  bowl: (u, v, a) => v * (1 - a * 0.4 + a * Math.sin(Math.PI * u)),
  wave: (u, v, a) => v + a * 0.5 * Math.sin(2 * Math.PI * u),
  rise: (u, v, a) => v - a * (u - 0.5),
  fall: (u, v, a) => v + a * (u - 0.5),
  grow: (u, v, a) => 1 - (1 - v) * (1 - a * 0.5 + a * u),
};

/** One line of words, its top at y and its middle at x. Returns the bent outline of each letter. */
export function bend({ t, f = 'lilita', w = 400, max = 190, min = 0, warp = 'none', a = 0.25, x = 240, y = 0, loose = 1, track = 0 }) {
  const font = fontOf(FONT[f]);
  const steady = SCRIPT.has(f);
  const letters = [];
  let pen = 0;
  const glyphs = [...t].map((c) => font.charToGlyph(c));
  glyphs.forEach((glyph, i) => {
    const k = 200 / font.unitsPerEm;
    const sign = i % 2 ? 1 : -1;
    const turn = steady ? 0 : sign * (1.5 + rnd() * 3) * loose * (Math.PI / 180);
    const size = steady ? 1 : 1 + (rnd() - 0.4) * 0.13 * loose;
    const drop = steady ? 0 : sign * (2 + rnd() * 5) * loose;
    const wide = glyph.advanceWidth * k;
    const cx = pen + wide / 2, cy = -70;
    const at = (px, py) => {
      const dx = (px - cx) * size, dy = (py - cy) * size;
      return [cx + dx * Math.cos(turn) - dy * Math.sin(turn), cy + dx * Math.sin(turn) + dy * Math.cos(turn) + drop];
    };
    const loops = [];
    let last = [0, 0];
    for (const c of glyph.getPath(pen, 0, 200).commands) {
      if (c.type === 'M') { loops.push([at(c.x, c.y)]); last = [c.x, c.y]; continue; }
      if (c.type === 'Z') continue;
      const [x0, y0] = last, loop = loops[loops.length - 1], n = 10;
      for (let j = 1; j <= n; j++) {
        const s = j / n, r = 1 - s;
        if (c.type === 'L') loop.push(at(x0 + (c.x - x0) * s, y0 + (c.y - y0) * s));
        else if (c.type === 'Q') loop.push(at(r * r * x0 + 2 * r * s * c.x1 + s * s * c.x, r * r * y0 + 2 * r * s * c.y1 + s * s * c.y));
        else loop.push(at(r ** 3 * x0 + 3 * r * r * s * c.x1 + 3 * r * s * s * c.x2 + s ** 3 * c.x, r ** 3 * y0 + 3 * r * r * s * c.y1 + 3 * r * s * s * c.y2 + s ** 3 * c.y));
      }
      last = [c.x, c.y];
    }
    if (loops.length) letters.push(loops);
    pen += (t[i] === ' ' ? Math.max(wide * 1.25, 62) : wide) + track + (glyphs[i + 1] ? font.getKerningValue(glyph, glyphs[i + 1]) * k : 0);
  });
  const all = letters.flat(2);
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const [l, r, top, bot] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let k = w / (r - l), wide = w, high = (bot - top) * k;
  // Too tall: squeeze a little first, then make it narrower.
  if (high > max) { const squeeze = Math.max(0.78, max / high); high *= squeeze; if (high > max) { wide *= max / high; high = max; } }
  if (high < min) high = Math.min(min, high * 1.45);
  const go = WARP[warp];
  const shape = letters.map((loops) => loops.map((loop) => loop.map(([px, py]) => {
    const u = (px - l) / (r - l), v = (py - top) / (bot - top);
    return [x - wide / 2 + u * wide, y + go(u, v, a) * high];
  })));
  const yy = shape.flat(2).map((p) => p[1]);
  const up = Math.min(...yy) - y;
  const paths = shape.map((loops) => loops.map((loop) => loop.map(([px, py]) => [px, py - up])));
  return {
    d: paths.map((loops) => loops.map((loop) => 'M' + loop.map(([px, py]) => px.toFixed(1) + ' ' + py.toFixed(1)).join('L') + 'Z').join('')),
    boxes: paths.map((loops) => { const q = loops.flat(); const X = q.map((p) => p[0]), Y = q.map((p) => p[1]); return [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)]; }),
    y, h: Math.max(...yy) - Math.min(...yy), w: wide, x,
  };
}
