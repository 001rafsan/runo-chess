// Every playing card, the back and the logo are painted on canvas, so they stay sharp at any size.
import * as THREE from 'three';
import { rng, spike } from './ink.js';
export { rng, spike };

export const CW = 384, CH = 595;
export const WOOD = { w: ['#f7ecd2', '#d8b98a'], b: ['#3b2a22', '#16100d'] }; // the two sides
export const GLYPH = { k: '\u265A', q: '\u265B', r: '\u265C', b: '\u265D', n: '\u265E', p: '\u265F' };
const INK = '#17161a', NUM = '"Arimo",Arial,Helvetica,sans-serif', LOGO = '"Lilita One",Impact,sans-serif';
export const WORD = 'RUNO', TAG = 'CHESS', TOP = 'CHECK!';
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const face = () => { const k = canvas(CW, CH), g = k.getContext('2d', { willReadFrequently: true }); return [k, g]; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function grunge(g, w, h, seed, n = 60) {
  const R = rng(seed); g.save(); g.fillStyle = '#fff';
  for (let i = 0; i < n; i++) { g.globalAlpha = .1 + R() * .4; g.beginPath(); g.arc(R() * w, R() * h, .4 + R() * 1.5, 0, 7); g.fill(); }
  g.restore();
}
// a menu tile: a piece on a wooden card; c: w or b, v: k q r b n p
function drawFace(c, v) {
  const [k, g] = face(), [a, b2] = c === 'b' ? ['#c4142f', '#5b0a16'] : ['#1f78e0', '#0c2e72'], [p1, p2] = WOOD[c] || WOOD.w;
  g.fillStyle = INK; g.fillRect(0, 0, CW, CH); rr(g, 14, 14, CW - 28, CH - 28, 26);
  const q = g.createLinearGradient(0, 0, CW, CH); q.addColorStop(0, a); q.addColorStop(1, b2); g.fillStyle = q; g.fill();
  g.save(); g.beginPath(); rr(g, 14, 14, CW - 28, CH - 28, 26); g.clip(); g.globalAlpha = .12; g.fillStyle = '#fff';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) if ((x + y) % 2) g.fillRect(x * 64, y * 76, 64, 76);
  g.restore();
  g.save(); g.translate(CW / 2, CH / 2 + 10); g.font = `400 300px "Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans",serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const t = (GLYPH[v] || GLYPH.k) + '\uFE0E'; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 26; g.shadowOffsetY = 16;
  g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = c === 'b' ? '#f4e6c8' : INK; g.strokeText(t, 0, 0); g.shadowColor = 'transparent';
  const f = g.createLinearGradient(0, -150, 0, 150); f.addColorStop(0, p1); f.addColorStop(1, p2); g.fillStyle = f; g.fillText(t, 0, 0); g.restore();
  grunge(g, CW, CH, c.charCodeAt(0) * 9 + v.charCodeAt(0), 50); return k;
}

// The RUNO wordmark with the game's own banner; drawn around (0, 0)
export function drawLogo(g, tag = TAG, top = TOP) {
  const L = [['R', -115, 3, -.03], ['U', -38, -2, .02], ['N', 40, -7, -.05], ['O', 118, -12, .03]];
  const each = f => L.forEach(([t, x, y, a]) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1.03, 1.06); g.font = `400 118px ${LOGO}`; f(t); g.restore(); });
  const shifted = (o, f) => { g.save(); g.translate(-o, o * .55); each(f); g.restore(); };
  g.save(); g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.save(); g.translate(0, 14); g.transform(1, -.05, 0, 1, 0, 0);
  g.strokeStyle = '#fff'; g.lineWidth = 21; for (const o of [0, 8, 15]) shifted(o, t => g.strokeText(t, 0, 0));
  g.strokeStyle = g.fillStyle = '#0d0c0e'; g.lineWidth = 13; for (let o = 0; o <= 15; o += 1.5) shifted(o, t => { g.strokeText(t, 0, 0); g.fillText(t, 0, 0); });
  const y = g.createLinearGradient(0, -100, 0, 10); y.addColorStop(0, '#fff06a'); y.addColorStop(1, '#ecd32c');
  g.fillStyle = y; each(t => g.fillText(t, 0, 0)); g.restore();
  g.save(); g.rotate(-.045); g.font = `400 25px ${LOGO}`; g.strokeStyle = '#0d0c0e'; g.lineWidth = 8; g.fillStyle = '#fff';
  g.strokeText(top, 8, 45); g.fillText(top, 8, 45);
  g.fillStyle = '#0d0c0e'; g.beginPath(); g.moveTo(-160, 53); g.lineTo(158, 47); g.lineTo(163, 103); g.lineTo(-155, 109); g.closePath(); g.fill();
  g.fillStyle = '#fff'; g.font = `400 56px ${LOGO}`; g.textAlign = 'left';
  const s = 290 / g.measureText(tag).width; let x = -142;
  [...tag].forEach((t, i) => { const w = g.measureText(t).width * s; g.save(); g.translate(x, 96 + (i % 2 ? -2 : 2)); g.rotate((i % 3 - 1) * .035); g.scale(s, 1); g.fillText(t, 0, 0); g.restore(); x += w; });
  g.restore(); g.restore();
}
function drawBack(style) {
  const [k, g] = face(), R = rng(5), blue = style === 'hill';
  g.fillStyle = INK; g.fillRect(0, 0, CW, CH);
  const gr = g.createRadialGradient(CW / 2, CH / 2, 30, CW / 2, CH / 2, 340); gr.addColorStop(0, blue ? '#1d5fd0' : '#b80a24'); gr.addColorStop(1, blue ? '#0c2e72' : '#830a1c');
  g.save(); rr(g, 21, 21, CW - 42, CH - 42, 24); g.fillStyle = gr; g.fill(); g.clip(); g.fillStyle = blue ? '#06173ad0' : '#4c0712d0';
  for (let i = 0; i < 64; i++) spike(g, CW / 2, CH / 2, i / 64 * 6.283 + R() * .08, 400, 120 + R() * 130, 3 + R() * 9);
  g.restore(); grunge(g, CW, CH, 77, 110);
  g.save(); g.translate(CW / 2, CH / 2 - 6); g.scale(.97, .97); drawLogo(g); g.restore();
  return k;
}

let aniso = 8;
export const setAniso = n => { aniso = n; };
export function toTexture(k, flipY = true) { const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.flipY = flipY; return t; }
const cache = new Map();
// c: suit (s h c d), v: rank; 'x' is a card this player may not see; style picks the back
export function cardMaterial(c, v, style = 'normal') {
  if (c === 'x' || v === 'back') { const key = 'back:' + style; if (!cache.has(key)) cache.set(key, new THREE.MeshBasicMaterial({ map: toTexture(drawBack(style), false) })); return cache.get(key); }
  const key = c + v; if (!cache.has(key)) cache.set(key, new THREE.MeshBasicMaterial({ map: toTexture(drawFace(c, v), false) }));
  return cache.get(key);
}
// the tiles that fly around the login world and the menu
export const SHOWCASE = [['w', 'k'], ['b', 'q'], ['w', 'n'], ['b', 'r'], ['w', 'b'], ['b', 'k'], ['w', 'q'], ['b', 'n'], ['w', 'p'], ['x', 'back']];
export const TOSS = [['w', 'q'], ['b', 'q'], ['w', 'k'], ['b', 'k'], ['w', 'n'], ['b', 'n'], ['w', 'r'], ['b', 'b']];
