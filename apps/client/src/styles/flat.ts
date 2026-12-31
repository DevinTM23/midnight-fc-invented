import { GOAL, type PlayState } from '@pixel-pitch/sim';
import { HAIR, SKIN } from '../sprites.ts';

/** Shared by the hand-drawn styles: a follow camera and a jointed figure. */
export interface Frame { s: PlayState; t: number; looks: { skin: number; hair: number }[]; phase: number[]; trail: { x: number; y: number }[] }
export type Draw = (g: CanvasRenderingContext2D, w: number, h: number, f: Frame) => void;

let camX = 40, camY = 34;
export function follow(s: PlayState, snap: boolean) { const k = snap ? 1 : 0.06; camX += (s.ball.x + 5 - camX) * k; camY += (s.ball.y - camY) * k; }
export const camera = () => ({ x: camX, y: camY });
const view = (w: number, h: number, span: number, tilt: number) => {
  const k = w / span, cx = Math.min(105 + 5 - span / 2, Math.max(span / 2 - 5, camX)), half = h / k / tilt / 2, cy = half * 2 > 76 ? 34 : Math.min(72 - half, Math.max(half - 4, camY));
  return { k, X: (m: number) => w / 2 + (m - cx) * k, Y: (m: number) => h / 2 + (m - cy) * k * tilt };
};
const byDepth = (s: PlayState) => s.players.slice().sort((a, b) => a.y - b.y);
const lines = (g: CanvasRenderingContext2D, X: (m: number) => number, Y: (m: number) => number) => {
  const box = (a: number, b: number, c: number, d: number) => g.strokeRect(X(a), Y(b), X(c) - X(a), Y(d) - Y(b));
  box(0, 0, 105, 68); box(88.5, 13.84, 105, 54.16); box(99.5, 24.84, 105, 43.16);
  g.beginPath(); g.moveTo(X(52.5), Y(0)); g.lineTo(X(52.5), Y(68)); g.stroke();
  g.beginPath(); g.ellipse(X(52.5), Y(34), X(9.15) - X(0), Y(9.15) - Y(0), 0, 0, 7); g.stroke();
};
/** Joint positions for a running figure, feet at the origin, one unit tall. `d` is 1 facing right. */
function pose(phase: number, run: number, d: number) {
  const a = Math.sin(phase) * run, b = Math.cos(phase) * run, lean = 0.1 * run * d;
  const hip = { x: 0, y: -0.44 - Math.abs(b) * 0.03 }, neck = { x: lean, y: -0.76 };
  const leg = (q: number, lift: number) => { const knee = { x: q * 0.2 * d, y: hip.y + 0.2 - Math.abs(q) * 0.03 }; return { knee, foot: { x: knee.x + (q * 0.12 - lift * 0.2) * d, y: knee.y + 0.22 - lift * 0.14 } }; };
  const arm = (q: number) => { const e = { x: neck.x + q * 0.15 * d, y: neck.y + 0.17 }; return { e, hand: { x: e.x + (0.1 + q * 0.06) * d, y: e.y + 0.06 - q * 0.05 } }; };
  return { hip, neck, head: { x: lean * 1.3, y: -0.89 }, legs: [leg(a, Math.max(0, b)), leg(-a, Math.max(0, -b))], arms: [arm(-a), arm(a)] };
}
const info = (f: Frame, i: number) => { const p = f.s.players[i]!, run = Math.min(1, Math.hypot(p.vx, p.vy) / 4); return { p, run, d: p.team === 0 ? (p.vx < -0.5 ? -1 : 1) : p.vx > 0.5 ? 1 : -1, look: f.looks[i]!, skin: SKIN[f.looks[i]!.skin - 1]!, hair: HAIR[f.looks[i]!.hair]! }; };
const kit = (p: { team: number; role: string }) => (p.role === 'keeper' ? ['#19c3b2', '#0b6b66'] : p.team === 0 ? ['#ffc928', '#1d2d7a'] : ['#e5383b', '#ffffff']) as [string, string];

/** C: cut paper. Flat shapes, layered shadows, limbs pinned like puppets, moving on twos. */
export const paper: Draw = (g, w, h, f) => {
  const { k, X, Y } = view(w, h, 50, 0.72), H = k * 4.1;
  g.fillStyle = '#5d9c59'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 21; i++) if (i % 2) { g.fillStyle = '#6bab64'; g.beginPath(); g.moveTo(X(i * 5), 0); for (let y = 0; y <= h; y += h / 6) g.lineTo(X(i * 5) + Math.sin(y * 0.03 + i) * 3, y); for (let y = h; y >= 0; y -= h / 6) g.lineTo(X(i * 5 + 5) + Math.sin(y * 0.03 + i * 2) * 3, y); g.fill(); }
  g.strokeStyle = '#fbf5e3'; g.lineWidth = k * 0.28; lines(g, X, Y);
  const sheet = (draw: () => void) => { g.save(); g.shadowColor = 'rgba(30,40,20,.45)'; g.shadowOffsetX = k * 0.16; g.shadowOffsetY = k * 0.22; g.shadowBlur = k * 0.12; draw(); g.restore(); };
  sheet(() => { g.fillStyle = '#fbf5e3'; const x = X(105), a = Y(GOAL.top), b = Y(GOAL.bottom); g.fillRect(x, a - k * 2.4, k * 2.2, b - a + k * 2.4); g.fillStyle = '#a9c7a0'; for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) g.fillRect(x + k * (0.25 + i * 0.48), a - k * 2.1 + j * ((b - a + k * 2) / 9), k * 0.34, (b - a) / 12); });
  const beat = Math.floor(f.t * 12) / 12;
  for (const q of byDepth(f.s)) {
    const { p, run, d, skin, hair } = info(f, q.id), [shirt, shorts] = kit(p), j = pose(f.phase[q.id]! + (beat - f.t) * 9, run, d);
    const bar = (a: { x: number; y: number }, b: { x: number; y: number }, wide: number, c: string) => sheet(() => { g.strokeStyle = c; g.lineWidth = wide * H; g.lineCap = 'round'; g.beginPath(); g.moveTo(a.x * H, a.y * H); g.lineTo(b.x * H, b.y * H); g.stroke(); });
    g.save(); g.translate(X(p.x), Y(p.y)); if (p.stun > 0) g.rotate(1.4 * d); else g.rotate(Math.sin(f.phase[q.id]!) * 0.05);
    bar(j.arms[1]!.e, j.arms[1]!.hand, 0.075, skin); bar(j.neck, j.arms[1]!.e, 0.1, shirt);
    for (const l of [j.legs[1]!, j.legs[0]!]) { bar(l.knee, l.foot, 0.085, shirt); bar(j.hip, l.knee, 0.1, skin); sheet(() => { g.fillStyle = '#2b2b33'; g.beginPath(); g.ellipse((l.foot.x + 0.04 * d) * H, l.foot.y * H, 0.09 * H, 0.05 * H, 0, 0, 7); g.fill(); }); }
    sheet(() => { g.fillStyle = shorts; g.beginPath(); g.moveTo(-0.13 * H, -0.5 * H); g.lineTo(0.13 * H, -0.5 * H); g.lineTo(0.17 * H, -0.32 * H); g.lineTo(-0.17 * H, -0.32 * H); g.fill(); });
    sheet(() => { g.fillStyle = shirt; g.beginPath(); g.moveTo((j.neck.x - 0.16) * H, j.neck.y * H); g.lineTo((j.neck.x + 0.16) * H, j.neck.y * H); g.lineTo(0.14 * H, -0.45 * H); g.lineTo(-0.14 * H, -0.45 * H); g.fill(); });
    bar(j.neck, j.arms[0]!.e, 0.1, shirt); bar(j.arms[0]!.e, j.arms[0]!.hand, 0.075, skin);
    sheet(() => { g.fillStyle = skin; g.beginPath(); g.arc(j.head.x * H, j.head.y * H, 0.125 * H, 0, 7); g.fill(); });
    g.fillStyle = hair; g.beginPath(); g.arc(j.head.x * H, (j.head.y - 0.02) * H, 0.13 * H, Math.PI * (d > 0 ? 0.85 : 0.98), Math.PI * (d > 0 ? 2.02 : 2.15)); g.fill();
    g.fillStyle = '#22222a'; g.beginPath(); g.arc((j.head.x + 0.06 * d) * H, (j.head.y + 0.02) * H, 0.016 * H, 0, 7); g.fill();
    g.restore();
  }
  const b = f.s.ball; g.save(); g.translate(X(b.x), Y(b.y) - b.z * k * 0.5 - k * 0.35); g.rotate(beat * 6); sheet(() => { g.fillStyle = '#fffdf4'; g.beginPath(); g.arc(0, 0, k * 0.42, 0, 7); g.fill(); }); g.fillStyle = '#2b2b33'; g.beginPath(); for (let i = 0; i < 5; i++) g.lineTo(Math.cos(i * 1.257) * k * 0.18, Math.sin(i * 1.257) * k * 0.18); g.fill(); g.restore();
};

/** D: neon night. Light on black: glowing strokes, long trails, no faces. */
export const neon: Draw = (g, w, h, f) => {
  const { k, X, Y } = view(w, h, 52, 0.66), H = k * 4;
  g.fillStyle = '#05060f'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(60,90,255,.16)'; g.lineWidth = 1; for (let i = 0; i <= 105; i += 3) { g.beginPath(); g.moveTo(X(i), 0); g.lineTo(X(i), h); g.stroke(); } for (let i = 0; i <= 68; i += 3) { g.beginPath(); g.moveTo(0, Y(i)); g.lineTo(w, Y(i)); g.stroke(); }
  const glow = (c: string, wide: number, draw: () => void) => { g.save(); g.lineCap = g.lineJoin = 'round'; g.shadowColor = c; g.shadowBlur = k * 1.1; g.strokeStyle = c; g.lineWidth = wide; draw(); g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = wide * 0.35; draw(); g.restore(); };
  glow('#2f6bff', k * 0.16, () => lines(g, X, Y));
  glow('#ff3df0', k * 0.24, () => { g.strokeRect(X(105), Y(GOAL.top), k * 2, Y(GOAL.bottom) - Y(GOAL.top)); });
  if (f.trail.length > 1) for (let i = 1; i < f.trail.length; i++) { const a = f.trail[i - 1]!, b = f.trail[i]!; g.strokeStyle = `rgba(255,255,255,${(i / f.trail.length) * 0.75})`; g.lineWidth = k * 0.5 * (i / f.trail.length); g.beginPath(); g.moveTo(X(a.x), Y(a.y) - k * 0.3); g.lineTo(X(b.x), Y(b.y) - k * 0.3); g.stroke(); }
  for (const q of byDepth(f.s)) {
    const { p, run, d } = info(f, q.id), c = p.role === 'keeper' ? '#7dff5a' : p.team === 0 ? '#ffc400' : '#ff2e55';
    g.save(); g.translate(X(p.x), Y(p.y)); g.fillStyle = `${c}30`; g.beginPath(); g.ellipse(0, 0, k * 1, k * 0.45, 0, 0, 7); g.fill();
    if (p.stun > 0) g.rotate(1.4 * d);
    for (let ghost = 2; ghost >= 0; ghost--) {
      const j = pose(f.phase[q.id]! - ghost * 0.5, run, d); g.save(); g.translate(-p.vx * ghost * k * 0.05, -p.vy * ghost * k * 0.033); g.globalAlpha = ghost ? 0.22 : 1;
      const body = () => { g.beginPath(); for (const l of j.legs) { g.moveTo(j.hip.x * H, j.hip.y * H); g.lineTo(l.knee.x * H, l.knee.y * H); g.lineTo(l.foot.x * H, l.foot.y * H); } g.moveTo(j.hip.x * H, j.hip.y * H); g.lineTo(j.neck.x * H, j.neck.y * H); for (const a of j.arms) { g.moveTo(j.neck.x * H, j.neck.y * H); g.lineTo(a.e.x * H, a.e.y * H); g.lineTo(a.hand.x * H, a.hand.y * H); } g.stroke(); g.beginPath(); g.arc(j.head.x * H, j.head.y * H, 0.09 * H, 0, 7); g.stroke(); };
      if (ghost) { g.strokeStyle = c; g.lineWidth = k * 0.3; g.lineCap = 'round'; body(); } else glow(c, k * 0.3, body);
      g.restore();
    }
    g.restore();
  }
  const b = f.s.ball; g.save(); g.shadowColor = '#fff'; g.shadowBlur = k * 1.6; g.fillStyle = '#fff'; g.beginPath(); g.arc(X(b.x), Y(b.y) - b.z * k * 0.5 - k * 0.3, k * 0.4, 0, 7); g.fill(); g.restore();
};

/** E: comic ink. Big heads, thick wobbling outlines, halftone shade, speed lines and impact stars. */
export const comic: Draw = (g, w, h, f) => {
  const { k, X, Y } = view(w, h, 44, 0.74), H = k * 4.4, boil = Math.floor(f.t * 8), jit = (n: number) => (Math.sin(n * 91.7 + boil * 37.3) * 0.5) * k * 0.09;
  g.fillStyle = '#8fd14f'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#7bc043'; for (let i = 0; i < 21; i += 2) g.fillRect(X(i * 5), 0, k * 5, h);
  g.fillStyle = 'rgba(40,110,40,.35)'; const step = k * 0.9; for (let y = h * 0.6; y < h; y += step) for (let x = ((y / step) % 2) * step * 0.5 - ((X(0) % step) + step) % step; x < w; x += step) { g.beginPath(); g.arc(x, y, step * 0.36 * ((y - h * 0.6) / (h * 0.4)), 0, 7); g.fill(); }
  g.strokeStyle = '#fff'; g.lineWidth = k * 0.3; lines(g, X, Y);
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = '#16161d'; g.lineWidth = k * 0.3; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.rect(X(105), Y(GOAL.top) - k * 2.4, k * 2.4, Y(GOAL.bottom) - Y(GOAL.top) + k * 2.4); g.fill(); g.stroke(); g.lineWidth = 1; for (let i = 1; i < 14; i++) { g.beginPath(); g.moveTo(X(105), Y(GOAL.top) - k * 2.4 + i * k * 0.8); g.lineTo(X(105) + k * 2.4, Y(GOAL.top) - k * 2.4 + i * k * 0.8); g.stroke(); }
  for (const q of byDepth(f.s)) {
    const { p, run, d, skin, hair } = info(f, q.id), [shirt, shorts] = kit(p), j = pose(f.phase[q.id]!, run, d), pace = Math.hypot(p.vx, p.vy);
    g.save(); g.translate(X(p.x), Y(p.y));
    g.fillStyle = 'rgba(22,22,29,.28)'; g.beginPath(); g.ellipse(0, 0, k * 1.1, k * 0.42, 0, 0, 7); g.fill();
    if (pace > 6.2) { g.strokeStyle = '#16161d'; g.lineWidth = k * 0.12; for (let i = 0; i < 3; i++) { const y = -H * (0.25 + i * 0.22), len = k * (1.4 + ((boil + i) % 3) * 0.7); g.beginPath(); g.moveTo(-d * k * 1.1, y); g.lineTo(-d * (k * 1.1 + len), y); g.stroke(); } }
    if (p.stun > 0) g.rotate(1.4 * d);
    const limb = (pts: { x: number; y: number }[], wide: number, c: string) => { for (const [cc, ww] of [['#16161d', wide * H + k * 0.34], [c, wide * H]] as const) { g.strokeStyle = cc; g.lineWidth = ww; g.beginPath(); pts.forEach((o, i) => g.lineTo(o.x * H + jit(i + q.id), o.y * H + jit(i + 9 + q.id))); g.stroke(); } };
    const shape = (c: string, pts: [number, number][]) => { g.fillStyle = c; g.strokeStyle = '#16161d'; g.lineWidth = k * 0.2; g.beginPath(); pts.forEach(([x, y], i) => g.lineTo(x * H + jit(i + 20 + q.id), y * H + jit(i + 31 + q.id))); g.closePath(); g.fill(); g.stroke(); };
    limb([j.neck, j.arms[1]!.e, j.arms[1]!.hand], 0.07, skin);
    for (const l of [j.legs[1]!, j.legs[0]!]) { limb([j.hip, l.knee], 0.09, skin); limb([l.knee, l.foot], 0.085, shirt); limb([{ x: l.foot.x - 0.02 * d, y: l.foot.y }, { x: l.foot.x + 0.09 * d, y: l.foot.y }], 0.05, '#fff'); }
    shape(shorts, [[-0.14, -0.5], [0.14, -0.5], [0.18, -0.33], [0, -0.36], [-0.18, -0.33]]);
    shape(shirt, [[j.neck.x - 0.17, j.neck.y], [j.neck.x + 0.17, j.neck.y], [0.15, -0.46], [-0.15, -0.46]]);
    limb([j.neck, j.arms[0]!.e], 0.09, shirt); limb([j.arms[0]!.e, j.arms[0]!.hand], 0.07, skin);
    const hx = j.head.x * H, hy = (j.head.y - 0.08) * H, r = 0.19 * H;
    g.fillStyle = skin; g.strokeStyle = '#16161d'; g.lineWidth = k * 0.2; g.beginPath(); g.ellipse(hx, hy, r, r * 0.95, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = hair; g.beginPath(); g.moveTo(hx - r * 1.02, hy); for (let i = 0; i <= 6; i++) g.lineTo(hx - r + (i / 6) * r * 2, hy - r * (i % 2 ? 1.35 : 0.95) + jit(i)); g.lineTo(hx + r * (d > 0 ? 0.9 : 1.02), hy - r * 0.35); g.lineTo(hx - r * (d > 0 ? 0.6 : 0.1), hy - r * 0.4); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.lineWidth = k * 0.1; g.beginPath(); g.ellipse(hx + d * r * 0.42, hy, r * 0.24, r * 0.3, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#16161d'; g.beginPath(); g.arc(hx + d * r * 0.52, hy + r * 0.04, r * 0.11, 0, 7); g.fill();
    g.beginPath(); g.lineWidth = k * 0.13; g.arc(hx + d * r * 0.4, hy + r * 0.42, r * 0.26, 0.2, 2.6); g.stroke();
    g.restore();
  }
  const b = f.s.ball, bx = X(b.x), by = Y(b.y) - b.z * k * 0.6 - k * 0.5;
  if (b.owner < 0 && b.age < 0.18) { g.fillStyle = '#ffe14d'; g.strokeStyle = '#16161d'; g.lineWidth = k * 0.2; g.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? k * 0.9 : k * 2; g.lineTo(bx + Math.cos(i * 0.393) * r, by + Math.sin(i * 0.393) * r); } g.closePath(); g.fill(); g.stroke(); }
  const v = Math.hypot(b.vx, b.vy); g.save(); g.translate(bx, by); g.rotate(Math.atan2(b.vy, b.vx)); g.scale(1 + Math.min(0.5, v / 50), 1 - Math.min(0.25, v / 90)); g.fillStyle = '#fff'; g.strokeStyle = '#16161d'; g.lineWidth = k * 0.2; g.beginPath(); g.arc(0, 0, k * 0.52, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#16161d'; g.beginPath(); g.arc(0, 0, k * 0.18, 0, 7); g.fill(); g.restore();
};
