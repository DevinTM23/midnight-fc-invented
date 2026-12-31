import type { Card, Look } from '@pixel-pitch/sim';
import { lookOf } from './save.ts';
import { HAIR, SKIN, type Kit } from './sprites.ts';

/** Hairstyles and facial hair the portrait can draw. Order matters: saves store the index. */
export const STYLES = ['Short', 'Buzz cut', 'Side part', 'Curly top', 'Afro', 'Braids', 'Bun', 'Long', 'Mohawk', 'Bald', 'Quiff', 'Headband', 'Cornrows'] as const;
export const BEARDS = ['None', 'Stubble', 'Moustache', 'Short beard', 'Full beard', 'Goatee'] as const;
export interface Face { style: number; beard: number; hair: number; skin: number }

/** Steady small differences, so two unknown players do not look like twins. */
const seedOf = (name: string) => { let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export function faceOf(p: Card): Face {
  const look = lookOf(p), s = seedOf(p.name), auto = look.style === undefined;
  return {
    skin: look.skin, hair: auto && look.hair === 0 && look.skin <= 3 ? [0, 0, 1, 1, 1, 2, 3, 4][(s >>> 5) % 8]! : look.hair,
    style: look.style ?? [0, 0, 2, 10, 1, 3, 3, 1, 2, 5, 12, 4, 7, 11, 6, 8, 9][s % 17]!, beard: look.beard ?? (p.age < 21 ? 0 : [0, 0, 0, 1, 1, 3, 4, 5, 2][(s >>> 9) % 9]!),
  };
}
export const asLook = (f: Face): Look => ({ skin: f.skin, hair: f.hair, style: f.style, beard: f.beard });

/** Everything that makes one face different from another. Distances are in drawing units on a 96 by 108 portrait. */
interface Shape {
  wide: number; long: number; jaw: number; chin: number; cheek: number;
  eyeW: number; eyeH: number; gap: number; tilt: number; iris: string;
  brow: number; arch: number; browY: number; noseW: number; noseL: number; bridge: number;
  lipW: number; lipT: number; ear: number; hairline: number; freckles: number; age: number; lean: number;
}
const EYES = ['#4a2e1a', '#5b3a22', '#3a2415', '#6b4a2a', '#2e1c10'] as const, PALE_EYES = ['#5b3a22', '#6f93ad', '#6d8b5e', '#7a8f9c', '#4a2e1a', '#7c6a3a'] as const;

function shapeOf(p: Card, skin: number): Shape {
  let h = seedOf(`${p.name}/${p.nat}`);
  const r = () => { h = (h + 0x6d2b79f5) >>> 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const of = (lo: number, hi: number) => lo + (hi - lo) * ((r() + r()) / 2), any = (lo: number, hi: number) => lo + (hi - lo) * r();
  const eyes = skin <= 2 ? PALE_EYES : EYES;
  return {
    wide: any(17, 20.2), long: any(26.5, 32.5), jaw: any(0.7, 0.94), chin: any(5.8, 10.2), cheek: r(),
    eyeW: of(5, 6.4), eyeH: any(1.8, 2.9), gap: any(8.6, 10.6), tilt: any(-0.8, 0.9), iris: eyes[Math.floor(r() * eyes.length)]!,
    brow: any(1.1, 2.7), arch: any(0.2, 2), browY: any(6, 8.4), noseW: any(4.8, 7.8), noseL: any(10.6, 14.6), bridge: any(0.4, 1),
    lipW: any(7, 9.8), lipT: any(1.6, 3.5), ear: any(5.4, 7.6), hairline: any(-1.5, 2.5), freckles: skin <= 2 && r() > 0.82 ? 0.7 : 0, age: Math.min(1, Math.max(0, (p.age - 25) / 11)), lean: any(-0.7, 0.7),
    
  };
}

const mixHex = (a: string, b: string, t: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
const alpha = (hex: string, a: number) => `${hex}${Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, '0')}`;
export const BUST_W = 120, BUST_H = 135;
const FINE = 4, UNIT = BUST_W / 96;
const drawn = new Map<string, HTMLCanvasElement>();

/**
 * A player's portrait. Drawn large with real light and shade, then brought down to a small grid with a limited palette
 * so it keeps the game's pixel look. `shout` opens the mouth, for celebrations.
 */
export function bust(p: Card, kit: Kit, shout = false): HTMLCanvasElement {
  const f = faceOf(p), key = `${p.name}/${p.nat}/${p.age}/${f.skin}${f.hair}/${f.style}/${f.beard}/${kit.shirt}${kit.shorts}${shout}`, had = drawn.get(key);
  if (had) return copy(had);
  const big = document.createElement('canvas'); big.width = BUST_W * FINE; big.height = BUST_H * FINE;
  const g = big.getContext('2d')!; g.scale(UNIT * FINE, UNIT * FINE); g.lineCap = g.lineJoin = 'round';
  paint(g, p, f, kit, shapeOf(p, f.skin), shout);
  const out = document.createElement('canvas'); out.width = BUST_W; out.height = BUST_H;
  const o = out.getContext('2d', { willReadFrequently: true })!; o.imageSmoothingQuality = 'high'; o.drawImage(big, 0, 0, BUST_W, BUST_H);
  const img = o.getImageData(0, 0, BUST_W, BUST_H), d = img.data;
  for (let i = 0; i < d.length; i += 4) { d[i + 3] = d[i + 3]! > 127 ? 255 : 0; for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, Math.round(d[i + c]! / 9) * 9); }
  o.putImageData(img, 0, 0);
  if (drawn.size > 400) drawn.clear();
  drawn.set(key, out);
  return copy(out);
}
const copy = (c: HTMLCanvasElement) => { const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; n.getContext('2d')!.drawImage(c, 0, 0); return n; };

function paint(g: CanvasRenderingContext2D, p: Card, f: Face, kit: Kit, s: Shape, shout: boolean) {
  let h = seedOf(p.name) ^ 0x5bd1e995; const rnd = () => { h = Math.imul(h ^ (h >>> 13), 0x5bd1e995) >>> 0; h ^= h >>> 15; return (h >>> 0) / 4294967296; };
  const base = mixHex(SKIN[f.skin - 1]!, rnd() > 0.5 ? '#c98a6a' : '#e0b890', 0.07), shade = mixHex(base, f.skin <= 2 ? '#8a3b2a' : '#2a0f0a', 0.42), deep = mixHex(base, '#1c0a08', 0.62), light = mixHex(base, '#fff1dc', f.skin >= 5 ? 0.26 : 0.4), red = mixHex(base, '#b8433a', 0.5);
  const hair = HAIR[f.hair]!, hairLo = mixHex(hair, '#000000', 0.45), hairHi = mixHex(hair, '#ffffff', f.hair === 0 ? 0.2 : 0.3);
  const X = 48, EYE = 50, TOP = 20, CHIN = EYE + s.long, W = s.wide, J = W * s.jaw;
  const glow = (x: number, y: number, rx: number, ry: number, color: string, a: number) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, alpha(color, a)); q.addColorStop(0.5, alpha(color, a * 0.55)); q.addColorStop(1, alpha(color, 0)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  const line = (w: number, color: string, ...pts: number[]) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0]!, pts[1]!); if (pts.length === 4) g.lineTo(pts[2]!, pts[3]!); else if (pts.length === 6) g.quadraticCurveTo(pts[2]!, pts[3]!, pts[4]!, pts[5]!); else g.bezierCurveTo(pts[2]!, pts[3]!, pts[4]!, pts[5]!, pts[6]!, pts[7]!); g.stroke(); };
  const face = () => { g.beginPath(); g.moveTo(X, TOP); g.bezierCurveTo(X + W * 0.72, TOP, X + W, 31, X + W, EYE - 3); g.bezierCurveTo(X + W, EYE + 7, X + W * 0.98, EYE + 11, X + J, EYE + s.long * 0.62); g.bezierCurveTo(X + J * 0.9, CHIN - 4, X + s.chin, CHIN, X, CHIN); g.bezierCurveTo(X - s.chin, CHIN, X - J * 0.9, CHIN - 4, X - J, EYE + s.long * 0.62); g.bezierCurveTo(X - W * 0.98, EYE + 11, X - W, EYE + 7, X - W, EYE - 3); g.bezierCurveTo(X - W, 31, X - W * 0.72, TOP, X, TOP); g.closePath(); };
  /** Half the face's width at a height, for hair and beards that follow it. */
  const half = (y: number) => { if (y < EYE - 3) { const t = Math.min(1, Math.max(0, (y - TOP) / (EYE - 3 - TOP))); return W * Math.sqrt(1 - (1 - t) ** 2); } const j = EYE + s.long * 0.62; if (y < j) return W + (J - W) * ((y - EYE + 3) / (j - EYE + 3)) ** 1.7; const t = Math.min(1, (y - j) / (CHIN - j)); return J * Math.sqrt(Math.max(0, 1 - t ** 1.9)); };
  /** Fills an area with single hairs. */
  const strands = (n: number, x0: number, y0: number, x1: number, y1: number, inside: (x: number, y: number) => boolean, way: (x: number, y: number) => [number, number], width = 0.5, a = 0.8) => { for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0); if (!inside(x, y)) continue; const [dx, dy] = way(x, y), q = rnd(); line(width, alpha(q < 0.45 ? hairLo : q < 0.72 ? hair : hairHi, a * (q >= 0.72 ? 0.6 : 1)), x, y, x + dx, y + dy); } };

  // Long hair, braids, afros and buns sit behind the head
  const back = (draw: () => void) => { g.fillStyle = mixHex(hair, '#000000', 0.25); g.beginPath(); draw(); g.fill(); };
  if (f.style === 7 || f.style === 11) { const end = f.style === 7 ? 86 : 82; back(() => { g.moveTo(X - W - 3, 38); g.bezierCurveTo(X - W - 7, 60, X - W - 5, 74, X - W + 1, end); g.lineTo(X + W - 1, end); g.bezierCurveTo(X + W + 5, 74, X + W + 7, 60, X + W + 3, 38); }); }
  if (f.style === 4) { back(() => { g.ellipse(X, 35, W + 11, 25, 0, 0, 7); }); for (let i = 0; i < 700; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()); g.strokeStyle = alpha(rnd() < 0.6 ? hairLo : hairHi, 0.55); g.lineWidth = 0.5; g.beginPath(); g.arc(X + Math.cos(a) * r * (W + 11), 35 + Math.sin(a) * r * 25, 0.9, 0, 4); g.stroke(); } }
  if (f.style === 6) { back(() => { g.ellipse(X, 13, 8, 7, 0, 0, 7); }); strands(120, X - 8, 6, X + 8, 20, (x, y) => ((x - X) / 8) ** 2 + ((y - 13) / 7) ** 2 < 1, (x) => [(X - x) * 0.4, 2.5], 0.6); }
  if (f.style === 5) for (let i = 0; i < 12; i++) { const sd = i % 2 ? 1 : -1, x = X + sd * (W - 1 + (i >> 1) * 1.1); for (let y = 40; y < 82 - (i % 3) * 4; y += 2.4) { g.fillStyle = Math.round(y) % 2 ? hair : hairLo; g.beginPath(); g.ellipse(x + Math.sin(y * 0.2 + i) * 0.5, y, 1.25, 1.5, 0, 0, 7); g.fill(); } }

  // Neck, shoulders and shirt
  const nw = 10.5 + W * 0.16; g.fillStyle = mixHex(base, shade, 0.35); g.beginPath(); g.moveTo(X - nw, 66); g.lineTo(X - nw - 1, 90); g.quadraticCurveTo(X, 104, X + nw + 1, 90); g.lineTo(X + nw, 66); g.fill();
  glow(X + 2, CHIN + 4, nw + 4, 11, deep, 0.85); line(0.8, alpha(shade, 0.6), X - 6, CHIN + 5, X - 4, 92, X - 2, 97); line(0.8, alpha(shade, 0.6), X + 6, CHIN + 5, X + 4, 92, X + 2, 97);
  const top = 87; g.fillStyle = kit.shirt; g.beginPath(); g.moveTo(X - nw - 2, top); g.bezierCurveTo(X - 26, 91, X - 40, 93, X - 45, 108); g.lineTo(X + 45, 108); g.bezierCurveTo(X + 40, 93, X + 26, 91, X + nw + 2, top); g.quadraticCurveTo(X, 106, X - nw - 2, top); g.fill();
  g.save(); g.clip(); glow(X + 34, 104, 26, 20, kit.shade, 0.95); glow(X - 26, 98, 18, 12, '#ffffff', 0.18); for (const q of [-1, 1]) line(1, alpha(kit.shade, 0.7), X + q * 24, 94, X + q * 27, 101, X + q * 26, 108); g.restore();
  line(2.4, kit.shorts, X - nw - 2, top + 0.4, X, 105.5, X + nw + 2, top + 0.4); line(0.7, alpha('#000000', 0.35), X - nw - 1.4, top - 1, X, 103, X + nw + 1.4, top - 1);

  // Ears
  for (const q of [-1, 1]) { const ex = X + q * (W + 0.8); g.fillStyle = q < 0 ? base : mixHex(base, shade, 0.45); g.beginPath(); g.ellipse(ex, EYE + 3, 2.9, s.ear, q * 0.14, 0, 7); g.fill(); line(0.8, alpha(shade, 0.9), ex + q * 0.4, EYE - 1, ex + q * 1.6, EYE + 3, ex, EYE + 6.5); glow(ex - q * 0.6, EYE + 3, 1.8, 3.4, deep, 0.5); }

  // Long hair falls either side of the face, over the ears and shoulders
  if (f.style === 7 || f.style === 11) for (const q of [-1, 1]) {
    const end = f.style === 7 ? 92 : 86, lock = () => { g.beginPath(); g.moveTo(X + q * (W - 5), 34); g.bezierCurveTo(X + q * (W + 7), 40, X + q * (W + 8), 66, X + q * (W + 3.5), end); g.lineTo(X + q * (W - 5), end - 3); g.bezierCurveTo(X + q * (W - 1), 70, X + q * (W - 1), 52, X + q * (W - 5), 34); g.closePath(); };
    lock(); g.fillStyle = q < 0 ? hair : mixHex(hair, '#000000', 0.2); g.fill(); g.save(); lock(); g.clip();
    for (let i = 0; i < 70; i++) { const k = rnd(), x = X + q * (W - 4 + k * 10); line(0.7, alpha(rnd() < 0.6 ? hairLo : hairHi, 0.6), X + q * (W - 5 + k * 5), 34, x + q, 52, x, 70, x - q * 2, end); } g.restore();
  }

  // Face, modelled by light from the upper left
  face(); g.fillStyle = base; g.fill(); g.save(); face(); g.clip();
  glow(X - 7, 34, 17, 12, light, 0.62); glow(X + W, EYE + 6, 13, 34, shade, 0.85); glow(X - W - 1, EYE + 12, 7, 26, shade, 0.5);
  for (const q of [-1, 1]) { glow(X + q * W * 0.62, EYE + 8, 7.5, 5, light, q < 0 ? 0.6 : 0.3); glow(X + q * W * 0.74, EYE + 16, 6, 9.5, shade, 0.28 + s.cheek * 0.42); glow(X + q * s.gap, EYE - 1.6, 7.6, 5.2, shade, 0.62); if (f.skin <= 3) glow(X + q * W * 0.58, EYE + 11, 6, 5, red, 0.22); }
  glow(X, CHIN - 1, s.chin + 7, 5, shade, 0.7); glow(X - 1.5, CHIN - 6.5, 5.5, 3.6, light, 0.42);
  if (s.freckles) for (let i = 0; i < 70; i++) { const x = X + (rnd() - 0.5) * W * 1.5, y = EYE + 3 + rnd() * 10; g.fillStyle = alpha(mixHex(base, '#8a4a22', 0.6), 0.55 * s.freckles); g.beginPath(); g.arc(x, y, 0.45, 0, 7); g.fill(); }
  if (s.age > 0.25) { const a = s.age * 0.55; for (const q of [-1, 1]) { line(0.7, alpha(shade, a), X + q * (s.noseW * 0.8), EYE + s.noseL - 1, X + q * (s.lipW + 1.5), EYE + s.noseL + 4, X + q * (s.lipW + 1.6), EYE + s.noseL + 9); line(0.5, alpha(shade, a), X + q * (s.gap - 4), EYE + 4.4, X + q * s.gap, EYE + 5.8, X + q * (s.gap + 4), EYE + 4.2); line(0.5, alpha(shade, a * 0.8), X + q * (s.gap + 7), EYE - 1, X + q * (s.gap + 9), EYE - 2); } line(0.5, alpha(shade, a * 0.8), X - 8, 35.5, X, 34.4, X + 8, 35.5); line(0.5, alpha(shade, a * 0.6), X - 7, 38.6, X, 37.8, X + 7, 38.6); }

  // Eyes
  for (const q of [-1, 1]) {
    const ex = X + q * s.gap + s.lean * 0.3, ey = EYE + (q > 0 ? s.lean * 0.25 : 0), w = s.eyeW, up = s.eyeH + (shout ? 0.3 : 0), inx = ex - q * w, outx = ex + q * w, oy = ey - s.tilt, iy = ey + 0.5;
    const almond = () => { g.beginPath(); g.moveTo(inx, iy); g.quadraticCurveTo(ex - q * 0.8, ey - up * 1.75, outx, oy); g.quadraticCurveTo(ex + q * 0.6, ey + up * 1.25, inx, iy); };
    almond(); g.fillStyle = '#ece4da'; g.fill(); g.save(); almond(); g.clip();
    const ir = 2.75; g.fillStyle = mixHex(s.iris, '#000000', 0.35); g.beginPath(); g.arc(ex, ey - 0.5, ir, 0, 7); g.fill(); g.fillStyle = s.iris; g.beginPath(); g.arc(ex, ey - 0.3, ir - 0.6, 0, 7); g.fill(); g.fillStyle = '#0d0806'; g.beginPath(); g.arc(ex, ey - 0.4, 1.25, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex - 0.9, ey - 1.5, 0.75, 0, 7); g.fill();
    glow(ex, ey - up * 1.5, w, up * 1.3, '#1a0c08', 0.6); g.restore();
    line(1, mixHex(deep, '#000000', 0.5), inx, iy, ex - q * 0.8, ey - up * 1.75, outx + q * 0.7, oy - 0.2); line(0.5, alpha(shade, 0.8), inx + q * 0.6, iy + 0.3, ex + q * 0.6, ey + up * 1.35, outx, oy + 0.4); line(0.6, alpha(shade, 0.75), inx + q, iy - up - 0.7, ex, ey - up * 1.75 - 2, outx + q * 0.3, oy - 1.7);
    // Brow: single hairs, thick near the nose and tapering outwards
    const by = EYE - s.browY + (q > 0 ? s.lean * 0.3 : 0), tone = f.style === 9 || f.hair === 0 ? '#1b1210' : mixHex(hair, '#1b1210', 0.35);
    for (let i = 0; i <= 26; i++) { const k = i / 26, x = inx - q * 0.4 + q * k * (w * 2 + 2.6), y = by + 0.9 - Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.62) * s.arch - (k > 0.7 ? -(k - 0.7) * 5 : 0), th = s.brow * (k < 0.12 ? 0.6 + k * 3.3 : 1 - Math.max(0, k - 0.5) * 1.25); line(0.75, alpha(tone, 0.82), x, y + th * 0.6, x + q * 0.9, y - th * 0.6); }
  }

  // Nose
  const ny = EYE + s.noseL, nW = s.noseW; glow(X + 3.2, EYE + s.noseL * 0.45, 2.6, s.noseL * 0.6, shade, 0.4 + s.bridge * 0.28); glow(X - 3.6, EYE + s.noseL * 0.4, 1.8, s.noseL * 0.5, shade, 0.26); glow(X - 0.5, EYE + s.noseL * 0.42, 1.7, s.noseL * 0.62, light, 0.62); glow(X - 0.6, ny - 2.2, nW * 0.46, 2.5, light, 0.68);
  glow(X, ny + 2, nW + 1.5, 2.8, deep, 0.5); for (const q of [-1, 1]) { line(0.9, alpha(shade, 0.95), X + q * nW * 0.72, ny - 4, X + q * (nW + 0.9), ny - 1.4, X + q * nW * 0.62, ny + 0.5); g.fillStyle = alpha(deep, 0.95); g.beginPath(); g.ellipse(X + q * nW * 0.42, ny + 0.2, nW * 0.21, 0.85, q * -0.25, 0, 7); g.fill(); }

  // Mouth
  const my = ny + Math.min(8.2, (CHIN - ny) * 0.42), lw = s.lipW, lip = mixHex(base, f.skin >= 5 ? '#6d2f34' : '#a8443f', f.skin >= 5 ? 0.42 : 0.4), lipLo = mixHex(lip, '#1c0808', 0.28), open = shout ? 4.4 : 0;
  line(0.8, alpha(shade, 0.35), X - 1, ny + 2, X - 1, my - s.lipT - 0.6);
  g.fillStyle = lipLo; g.beginPath(); g.moveTo(X - lw, my); g.quadraticCurveTo(X - lw * 0.45, my - s.lipT * 1.25, X - 1.6, my - s.lipT); g.quadraticCurveTo(X, my - s.lipT * 0.62, X + 1.6, my - s.lipT); g.quadraticCurveTo(X + lw * 0.45, my - s.lipT * 1.25, X + lw, my); g.quadraticCurveTo(X, my + 1, X - lw, my); g.fill();
  if (open) { g.fillStyle = '#3a0d0f'; g.beginPath(); g.ellipse(X, my + open * 0.55, lw * 0.82, open, 0, 0, 7); g.fill(); g.fillStyle = '#f3eee6'; g.fillRect(X - lw * 0.62, my - open * 0.3, lw * 1.24, 1.7); g.fillStyle = '#a8443f'; g.beginPath(); g.ellipse(X, my + open * 1.1, lw * 0.45, open * 0.35, 0, 0, 7); g.fill(); }
  const ly = my + open * 1.45; g.fillStyle = lip; g.beginPath(); g.moveTo(X - lw * 0.94, ly + 0.1); g.quadraticCurveTo(X, ly + s.lipT * 2.3, X + lw * 0.94, ly + 0.1); g.quadraticCurveTo(X, ly + 0.9, X - lw * 0.94, ly + 0.1); g.fill(); glow(X - 1.5, ly + s.lipT * 0.72, lw * 0.4, s.lipT * 0.42, light, 0.5);
  if (!open) line(0.75, alpha(deep, 0.95), X - lw - 0.6, my - 1.1 + s.lean * 0.3, X, my + 1.3, X + lw + 0.6, my - 1.1 - s.lean * 0.3); glow(X, ly + s.lipT * 1.5 + 1.6, lw * 0.62, 1.7, shade, 0.65); for (const q of [-1, 1]) glow(X + q * (lw + 1), my + 0.4, 1.6, 1.8, shade, 0.6);

  // Facial hair, one strand at a time
  if (f.beard) {
    const kind = f.beard, region = (x: number, y: number) => { const a = Math.abs(x - X), w = half(y), tash = y > ny + 1.6 && y < my - s.lipT * 0.8 + a * 0.12 && a < lw + 1.6, lips = y > my - s.lipT - 0.3 && y < ly + s.lipT * 1.25 && a < lw * (1.02 - Math.abs(y - my) * 0.05), chin = y > ly + s.lipT * 1.4 + 0.8, side = a > w - 4.2 - Math.max(0, y - EYE - 6) * 0.42 && y > EYE + 3; if (lips || a > w - 0.2) return false; return kind === 2 ? tash : kind === 5 ? (chin && a < 6.5) || (tash && a > 1.2) : tash || side || chin; };
    const n = [0, 2600, 1500, 3600, 5200, 1900][kind]!, lengthy = [0, 0.3, 1.5, 1.3, 2.4, 1.6][kind]!; if (kind === 1) for (let y = EYE + 5; y < CHIN; y += 0.9) for (let x = X - W; x < X + W; x += 0.9) if (region(x, y)) { g.fillStyle = alpha(mixHex(hair, base, 0.4), 0.2); g.fillRect(x, y, 1, 1); }
    if (kind >= 3) for (let y = EYE + 3; y < CHIN; y += 0.9) for (let x = X - W; x < X + W; x += 0.9) if (region(x, y)) { g.fillStyle = alpha(hair, kind === 4 ? 0.62 : 0.38); g.fillRect(x, y, 1, 1); }
    strands(n, X - W, EYE + 2, X + W, CHIN, region, (x) => [(x - X) * 0.02, lengthy], kind === 1 ? 0.35 : 0.5, kind === 1 ? 0.2 : 0.8);
  }
  g.restore();
  if (f.beard === 4) strands(420, X - J * 0.8, CHIN - 3, X + J * 0.8, CHIN + 3.5, (x, y) => ((x - X) / (J * 0.82)) ** 2 + ((y - CHIN + 2) / 5) ** 2 < 1, (x) => [(X - x) * 0.05, 2], 0.6, 0.9);

  // Hair on top
  const rise = [2.2, 0.6, 5, 6, 0, 2, 1.6, 4, 0.5, 0, 6.5, 2.4, 1.2][f.style]!, front = 31 + s.hairline + s.age * 1.6 - (f.style === 10 ? 2 : 0) + ([3, 7].includes(f.style) ? 2.4 : 0), tail = [7, 11, 5].includes(f.style) ? 8 : f.style === 6 ? -2 : 2 + (rnd() * 3 - 1), faded = [1, 3, 8, 10, 12].includes(f.style);
  if (f.style !== 9) {
    const outer = W + (rise > 3 ? 2.2 : 1.1), cap = () => { g.beginPath(); g.moveTo(X - W - 0.4, EYE + tail); g.lineTo(X - outer, 38); g.bezierCurveTo(X - outer, TOP - rise - 1, X - W * 0.55, TOP - rise - 3, X, TOP - rise - 2.4); g.bezierCurveTo(X + W * 0.6, TOP - rise - 3, X + outer, TOP - rise, X + outer, 38); g.lineTo(X + W + 0.4, EYE + tail); g.lineTo(X + W - 2.3, EYE - 3); g.lineTo(X + W - 3.6, front + 7); g.quadraticCurveTo(X + W * 0.74, front - 1.5 + s.age * -2, X + W * 0.36, front + 0.4); g.quadraticCurveTo(X, front + (f.style === 2 ? 2.4 : 1), X - W * 0.36, front + (f.style === 2 ? -1.6 : 0.4)); g.quadraticCurveTo(X - W * 0.74, front - 1.5 + s.age * -2, X - W + 3.6, front + 7); g.lineTo(X - W + 2.3, EYE - 3); g.closePath(); };
    const within = (x: number, y: number) => g.isPointInPath(x * UNIT * FINE, y * UNIT * FINE);
    if (f.style === 1 || f.style === 8 || f.style === 12) { cap(); g.fillStyle = alpha(hair, f.style === 1 ? 0.66 : 0.5); g.fill(); g.save(); cap(); g.clip(); for (let i = 0; i < 1900; i++) { g.fillStyle = alpha(rnd() < 0.7 ? hairLo : hairHi, 0.5); g.fillRect(X - W - 2 + rnd() * (W * 2 + 4), 14 + rnd() * 42, 0.6, 0.6); } if (f.style === 12) for (let i = -6; i <= 6; i++) { line(1.7, hair, X + i * 2.2, front + 1, X + i * 3, 24, X + i * 2.4, 14); line(0.6, alpha(base, 0.8), X + i * 2.2 + 1.3, front + 1, X + i * 3 + 1.5, 24, X + i * 2.4 + 1.2, 14); } g.restore(); if (f.style === 8) { g.fillStyle = hair; g.beginPath(); g.moveTo(X - 7, front + 2); g.bezierCurveTo(X - 8, 12, X - 5, 6, X, 6); g.bezierCurveTo(X + 5, 6, X + 8, 12, X + 7, front + 2); g.fill(); strands(420, X - 8, 6, X + 8, front + 2, (x, y) => Math.abs(x - X) < 7.4 - Math.max(0, 14 - y) * 0.5, () => [rnd() - 0.5, -4], 0.6); } }
    else {
      cap(); g.fillStyle = hair; g.fill(); g.save(); cap(); g.clip();
      glow(X - 8, 20, 13, 9, hairHi, 0.55); glow(X + W, 34, 9, 20, hairLo, 0.8);
      if (f.style === 3 || f.style === 4) for (let i = 0; i < 620; i++) { const x = X - W - 3 + rnd() * (W * 2 + 6), y = 8 + rnd() * 34; g.strokeStyle = alpha(rnd() < 0.55 ? hairLo : hairHi, 0.75); g.lineWidth = 0.65; g.beginPath(); g.arc(x, y, 1.1 + rnd() * 0.7, rnd() * 6, rnd() * 6 + 3.6); g.stroke(); }
      else { cap(); const way: (x: number, y: number) => [number, number] = f.style === 2 ? (x) => [x < X - 6 ? -4 : 5.5, x < X - 6 ? 3 : 2.2] : f.style === 10 ? () => [2.2, -5] : f.style === 6 || f.style === 11 ? (x) => [(X - x) * 0.18, -5] : f.style === 5 ? (x) => [(x - X) * 0.1, 5] : (x) => [(x - X) * 0.12, 3.6]; strands(1500, X - W - 3, 8, X + W + 3, EYE + 8, within, way, 0.55); if (f.style === 2) line(0.9, alpha(mixHex(base, hair, 0.35), 0.9), X - 6.5, 17, X - 7.5, 24, X - 7, front + 0.5); }
      if (faded) for (const q of [-1, 1]) glow(X + q * (W + 0.5), 45, 5.2, 14, base, 0.78);
      g.restore();
      // Soften the hairline with loose hairs
      strands(110, X - W + 4, front - 2.5, X + W - 4, front + 1.8, (x, y) => Math.abs(y - front) < 2.4 && Math.abs(x - X) < W - 4, () => [(rnd() - 0.5) * 1.6, 1.7], 0.5, 0.8);
      if (f.style === 3) for (let i = 0; i < 24; i++) { const a = Math.PI * (1.04 + (i / 23) * 0.92); g.fillStyle = i % 3 ? hair : hairLo; g.beginPath(); g.arc(X + Math.cos(a) * (outer - 0.5), 34 + Math.sin(a) * (18 + rise), 2.3 + rnd() * 0.9, 0, 7); g.fill(); }
    }
  }
  if (f.style === 11) { g.fillStyle = '#f2f2f2'; g.beginPath(); g.moveTo(X - W - 0.6, front + 5.6); g.quadraticCurveTo(X, front - 1.4, X + W + 0.6, front + 5.6); g.lineTo(X + W + 0.6, front + 8.4); g.quadraticCurveTo(X, front + 1.4, X - W - 0.6, front + 8.4); g.fill(); }
}

/** Just the face, square, for wrapping onto the 3D players. */
export function facePatch(p: Card, kit: Kit): HTMLCanvasElement {
  const b = bust(p, kit, true), s = shapeOf(p, faceOf(p).skin), c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!, w = s.wide * 1.72 * UNIT, y0 = 27 * UNIT, y1 = (50 + s.long - 1) * UNIT; x.imageSmoothingEnabled = false;
  x.fillStyle = SKIN[faceOf(p).skin - 1]!; x.fillRect(0, 0, 64, 64); x.drawImage(b, BUST_W / 2 - w / 2, y0, w, y1 - y0, 0, 0, 64, 64);
  return c;
}
