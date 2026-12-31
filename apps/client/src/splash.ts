import { cells } from './glyphs.ts';
import type { Scene3D } from './intro3d.ts';
import { CREATORS } from './name.ts';
import { DEMO_KITS, extra, sprite, SPRITE_H } from './sprites.ts';

/**
 * Opening animation. In 3D: passes, a bicycle kick, and a knee slide that smashes through the credits.
 * Browsers without 3D, or a slow download, get a flat pixel version of the same idea.
 */
interface Dot { x: number; y: number; size: number; big: boolean; a: number; r: number; lag: number }

function letters(text: string, cx: number, top: number, size: number, big: boolean): Dot[] {
  return cells(text).map((c) => ({
    x: Math.round(cx + c.x * size), y: top + c.y * size, size, big, a: Math.random() * Math.PI * 2, r: 60 + Math.random() * 260, lag: Math.random() * 0.35,
  }));
}
const ease = (t: number) => 1 - (1 - t) ** 3;
const unit = (t: number) => Math.min(1, Math.max(0, t));

const RUN = 1.3, STRIKE = 0.55, GATHER = 1.1, HOLD = 1.6, FADE = 0.4;
const CREDITS = GATHER + HOLD + FADE;
/** How long to wait for the 3D scene before using the flat one. */
const PATIENCE_MS = 2500;

export function playSplash(canvas: HTMLCanvasElement, canvas3d: HTMLCanvasElement, done: () => void) {
  const g = canvas.getContext('2d')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, dots: Dot[] = [], stars: [number, number, number][] = [];
  const size = () => {
    const scale = Math.max(1, Math.min(innerWidth / 200, innerHeight / 130));
    w = canvas.width = Math.ceil(innerWidth / scale); h = canvas.height = Math.ceil(innerHeight / scale);
    g.imageSmoothingEnabled = false;
    const big = w >= 270 ? 3 : 2, mid = Math.round(h * 0.42);
    // One line when it fits, otherwise the names stack.
    const wide = 14 * 6 * big < w - 16;
    dots = [...letters('CREATED BY', w / 2, mid - 24, 1, false), ...(wide ? letters(`${CREATORS[0]} and ${CREATORS[1]}`, w / 2, mid - 6, big, true)
      : [...letters(CREATORS[0], w / 2, mid - 8, 3, true), ...letters('AND', w / 2, mid + 19, 1, false), ...letters(CREATORS[1], w / 2, mid + 32, 3, true)])];
    stars = Array.from({ length: 40 }, () => [Math.random() * w, Math.random() * h * 0.55, Math.random() * 6]);
  };
  size();
  const button = document.getElementById('splash-skip');
  let over = false, scene: Scene3D | null = null, action = RUN + STRIKE, start = 0;
  const finish = () => {
    if (over) return;
    over = true;
    scene?.dispose();
    removeEventListener('resize', refit); removeEventListener('keydown', skip); canvas.removeEventListener('pointerdown', finish); button?.removeEventListener('click', finish);
    done();
  };
  const skip = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); finish(); } };
  const refit = () => { size(); scene?.resize(); };
  addEventListener('resize', refit); addEventListener('keydown', skip); canvas.addEventListener('pointerdown', finish); button?.addEventListener('click', finish);

  const frame = (now: number) => {
    if (over) return;
    const total = action + (scene ? FADE : CREDITS);
    const t = (still ? action + GATHER : 0) + (now - start) / 1000;
    if (t >= total) { finish(); return; }
    const burst = action;
    if (scene) {
      scene.draw(t);
      g.clearRect(0, 0, w, h);
    } else flat(t, burst);
    if (!scene && t >= burst) credits(t - burst);
    const out = unit((t - (total - FADE)) / FADE);
    if (out > 0) { g.fillStyle = `rgba(10,16,48,${out})`; g.fillRect(0, 0, w, h); }
    requestAnimationFrame(frame);
  };

  /** The flat scene behind and before the credits. */
  const flat = (t: number, burst: number) => {
    const ground = Math.round(h * 0.78);
    g.fillStyle = '#0a1030'; g.fillRect(0, 0, w, h);
    for (const [x, y, p] of stars) { g.fillStyle = Math.sin(t * 3 + p) > 0.4 ? '#ffffff' : '#55608f'; g.fillRect(x, y, 1, 1); }
    for (let x = 0; x < w; x += 14) { g.fillStyle = (x / 14) % 2 ? '#1f6a37' : '#1b5e30'; g.fillRect(x, ground - 6, 14, h); }
    // Floodlights
    for (const x of [w * 0.12, w * 0.88]) {
      g.fillStyle = '#2b3566'; g.fillRect(x, ground - 62, 2, 56);
      g.fillStyle = '#fff6c8'; g.fillRect(x - 6, ground - 68, 14, 6);
      g.fillStyle = 'rgba(255,246,200,.07)';
      for (let i = 0; i < 5; i++) g.fillRect(x - 10 - i * 7, ground - 62 + i * 12, 22 + i * 14, 12);
    }
    const spot = Math.round(w * 0.5);
    if (t < burst) {
      const run = unit(t / RUN), x = Math.round(-10 + (spot + 4) * run);
      const kick = unit((t - RUN) / STRIKE);
      g.save(); g.translate(x, ground); g.scale(2, 2);
      g.drawImage(sprite(DEMO_KITS.home, extra(1), kick > 0 ? 'runA' : Math.floor(t * 11) % 2 ? 'runA' : 'runB', false), -3, -SPRITE_H);
      g.restore();
      // The ball rolls ahead, then flies straight at the screen.
      const bx = kick > 0 ? spot + 14 + (w / 2 - spot - 14) * kick : x + 12 + Math.sin(t * 14) * 2;
      const by = kick > 0 ? ground - 4 + (h * 0.42 - ground + 4) * ease(kick) : ground - 4;
      const r = 2 + kick * kick * h * 0.35;
      g.fillStyle = '#15151c'; g.fillRect(bx - r - 1, by - r + 1, r * 2 + 2, r * 2 - 2); g.fillRect(bx - r + 1, by - r - 1, r * 2 - 2, r * 2 + 2);
      g.fillStyle = '#ffffff'; g.fillRect(bx - r, by - r + 1, r * 2, r * 2 - 2); g.fillRect(bx - r + 1, by - r, r * 2 - 2, r * 2);
      if (r > 8) { g.fillStyle = '#15151c'; g.fillRect(bx - r / 3, by - r / 3, r / 1.5, r / 1.5); }
    }
  };

  /** Pixels burst out of the slide and settle into the names. */
  const credits = (u: number) => {
      const sweep = ((u - GATHER) / 0.8) * (w + 40) - 20;
      for (const d of dots) {
        const k = still ? 1 : ease(unit((u - d.lag) / (GATHER - 0.35))), away = (1 - k) * d.r, spin = d.a + (1 - k) * 2.4;
        const x = d.x + Math.cos(spin) * away, y = d.y + Math.sin(spin) * away * 0.7;
        if (d.big && k === 1) { g.fillStyle = '#a87b12'; g.fillRect(x, y + d.size, d.size, d.size); }
      }
      for (const d of dots) {
        const k = still ? 1 : ease(unit((u - d.lag) / (GATHER - 0.35))), away = (1 - k) * d.r, spin = d.a + (1 - k) * 2.4;
        const lit = !still && Math.abs(d.x + d.y * 0.5 - sweep) < 9;
        g.fillStyle = lit || !d.big ? '#ffffff' : '#ffd23f';
        g.fillRect(Math.round(d.x + Math.cos(spin) * away), Math.round(d.y + Math.sin(spin) * away * 0.7), d.size, d.size);
      }
      const flash = 1 - unit(u / 0.3);
      if (!still && flash > 0) { g.fillStyle = `rgba(255,255,255,${flash * 0.55})`; g.fillRect(0, 0, w, h); }
  };

  const begin = (s: Scene3D | null) => {
    if (over) { s?.dispose(); return; }
    scene = s;
    if (s) { s.resize(); action = s.length; } else canvas3d.hidden = true;
    start = performance.now();
    requestAnimationFrame(frame);
  };
  let waiting = true;
  const settle = (s: Scene3D | null) => { if (waiting) { waiting = false; begin(s); } else s?.dispose(); };
  if (still) { settle(null); return; }
  setTimeout(() => settle(null), PATIENCE_MS);
  import('./intro3d.ts').then((m) => settle(m.createScene(canvas3d))).catch(() => settle(null));
}

