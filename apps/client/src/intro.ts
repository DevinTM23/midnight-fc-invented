import { extra, sprite, DEMO_KITS, type Pose } from './sprites.ts';

const W = 150, H = 64;
type Draw = (g: CanvasRenderingContext2D, t: number) => void;
interface Step { title: string; text: string; draw: Draw }

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
const run = (t: number): Pose => (Math.floor(t * 24) % 2 ? 'runA' : 'runB');
function man(g: CanvasRenderingContext2D, kit: keyof typeof DEMO_KITS, x: number, y: number, pose: Pose = 'stand', look = 0) {
  g.fillStyle = 'rgba(8,40,20,.45)'; g.fillRect(Math.round(x) - 3, Math.round(y) - 1, 7, 2);
  const img = sprite(DEMO_KITS[kit], extra(look), kit === 'keeper' ? 'keepA' : pose, kit !== 'home');
  g.drawImage(img, Math.round(x) - (img.width >> 1), Math.round(y) - img.height);
}
function ball(g: CanvasRenderingContext2D, x: number, y: number) {
  const bx = Math.round(x) - 1, by = Math.round(y) - 3;
  g.fillStyle = '#15151c'; g.fillRect(bx - 1, by, 5, 3); g.fillRect(bx, by - 1, 3, 5);
  g.fillStyle = '#fff'; g.fillRect(bx, by, 3, 3);
}
function finger(g: CanvasRenderingContext2D, x: number, y: number) {
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(Math.round(x) - 4, Math.round(y) - 3, 9, 7); g.fillRect(Math.round(x) - 3, Math.round(y) - 4, 7, 9);
  g.fillStyle = '#fff'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
}
function dots(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, shown: number) {
  g.fillStyle = '#fff';
  for (let i = 1; i <= 8 * shown; i++) g.fillRect(Math.round(lerp(x0, x1, i / 8)), Math.round(lerp(y0, y1, i / 8)), 2, 2);
}
function circle(g: CanvasRenderingContext2D, x: number, y: number, on: boolean) {
  g.fillStyle = on ? '#ffd23f' : 'rgba(255,255,255,.6)';
  for (let i = 0; i < 24; i++) {
    const r = (i / 24) * Math.PI * 2;
    g.fillRect(Math.round(x + Math.cos(r) * 20), Math.round(y + Math.sin(r) * 14), on ? 2 : 1, on ? 2 : 1);
  }
}

// Each picture loops with t going from 0 to 1.
export const STEPS: readonly Step[] = [
  {
    title: 'Pull back to pass', text: 'Pull back from the circle around your player and let go. Short pull, short pass. You can also drag from anywhere.',
    draw(g, t) {
      const pull = lerp(0, 1, t / 0.45), fly = (t - 0.5) / 0.35;
      man(g, 'home', 50, 40); man(g, 'home', 122, 34, 'stand', 1);
      if (t < 0.5) { dots(g, 55, 38, 116, 34, pull); finger(g, lerp(50, 14, pull), lerp(35, 38, pull)); }
      ball(g, fly > 0 ? lerp(54, 118, fly) : 54, fly > 0 ? lerp(40, 34, fly) - Math.sin(Math.min(1, fly) * Math.PI) * 9 : 40);
    },
  },
  {
    title: 'Aim for the circle', text: 'Aim inside a teammate\u2019s circle and it turns gold. The pass locks on and curves to them.',
    draw(g, t) {
      const aimY = lerp(8, 24, t / 0.4), on = t > 0.28, fly = (t - 0.5) / 0.35;
      circle(g, 112, 32, on); man(g, 'home', 112, 36, 'stand', 1); man(g, 'home', 30, 46);
      if (t < 0.5) dots(g, 35, 44, 106, on ? 34 : aimY, 1);
      ball(g, fly > 0 ? lerp(34, 108, fly) : 34, fly > 0 ? lerp(46, 36, fly) - Math.sin(Math.min(1, fly) * Math.PI) * 9 : 46);
    },
  },
  {
    title: 'Swipe to dodge', text: 'Quick swipe up or down to beat a tackle, forward to sprint, back to stall. Or use the W, A, S and D keys.',
    draw(g, t) {
      const x = lerp(24, 128, t), y = lerp(44, 24, (t - 0.35) / 0.15);
      man(g, 'away', lerp(104, 72, t / 0.45), 44, t > 0.5 ? 'down' : run(t), 2);
      man(g, 'home', x, y, run(t)); ball(g, x + 5, y);
      if (t > 0.25 && t < 0.55) finger(g, 20, lerp(56, 14, (t - 0.28) / 0.2));
    },
  },
  {
    title: 'Bicycle kick', text: 'Cross it to a teammate near goal and press B, or tap the button, just before the ball arrives. Too early and you may miss it.',
    draw(g, t) {
      g.fillStyle = 'rgba(255,255,255,.35)'; for (let y = 14; y < 52; y += 3) g.fillRect(138, y, 10, 1);
      g.fillStyle = '#fff'; g.fillRect(136, 12, 2, 40);
      const cross = t / 0.5, shot = (t - 0.5) / 0.2, up = t > 0.4 && t < 0.72;
      man(g, 'home', 24, 58, 'stand', 1); man(g, 'keeper', 130, lerp(34, 42, shot));
      man(g, 'home', 96, up ? 32 : 38, up ? 'bike' : t > 0.72 ? 'down' : 'stand');
      ball(g, shot > 0 ? lerp(97, 142, shot) : lerp(29, 97, cross), shot > 0 ? lerp(23, 20, shot) : lerp(57, 23, cross) - Math.sin(Math.min(1, cross) * Math.PI) * 14);
      if (t > 0.3 && t < 0.5) { g.fillStyle = '#ffd23f'; g.fillRect(90, 4, 13, 13); g.fillStyle = '#10183f'; ['1110', '1001', '1110', '1001', '1110'].forEach((r, j) => [...r].forEach((c, i) => { if (c === '1') g.fillRect(92 + i * 2, 6 + j * 2, 2, 2); })); }
    },
  },
  {
    title: 'Score, then defend', text: 'Keep the ball until you shoot. Close to goal, aim at the net or press the right arrow key. Lose it and they attack while you watch. A red circle means offside.',
    draw(g, t) {
      g.fillStyle = 'rgba(255,255,255,.35)'; for (let y = 14; y < 52; y += 3) g.fillRect(138, y, 10, 1);
      g.fillStyle = '#fff'; g.fillRect(136, 12, 2, 40);
      const x = lerp(18, 92, t / 0.6), fly = (t - 0.62) / 0.18;
      man(g, 'keeper', 130, lerp(34, 40, fly)); man(g, 'home', x, 38, t < 0.6 ? run(t) : 'stand');
      ball(g, fly > 0 ? lerp(97, 141, fly) : x + 5, fly > 0 ? lerp(38, 22, fly) : 38);
    },
  },
];

/** Plays the how-to-play pages in `root`. Calls `done` when finished or skipped. */
export function bindIntro(root: HTMLElement, done: () => void) {
  const q = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const canvas = q<HTMLCanvasElement>('canvas'), next = q<HTMLButtonElement>('#intro-next'), back = q<HTMLButtonElement>('#intro-back');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let step = 0, start = 0, playing = false;

  const frame = (now: number) => {
    if (!playing) return;
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#2f8f49' : '#2a8442'; g.fillRect(i * 15, 0, 15, H); }
    STEPS[step]!.draw(g, still.matches ? 0.4 : ((now - start) / 2600) % 1);
    requestAnimationFrame(frame);
  };
  const show = () => {
    const s = STEPS[step]!;
    q('h1').textContent = s.title;
    q('#intro-text').textContent = s.text;
    q('#intro-count').textContent = `${step + 1} of ${STEPS.length}`;
    next.textContent = step === STEPS.length - 1 ? 'Start' : 'Next';
    back.disabled = step === 0;
    start = performance.now();
  };
  const finish = () => { playing = false; done(); };
  next.addEventListener('click', () => { if (step === STEPS.length - 1) finish(); else { step++; show(); } });
  back.addEventListener('click', () => { step = Math.max(0, step - 1); show(); next.focus(); });
  q('#intro-skip').addEventListener('click', finish);

  return () => { step = 0; show(); if (!playing) { playing = true; requestAnimationFrame(frame); } next.focus(); };
}
