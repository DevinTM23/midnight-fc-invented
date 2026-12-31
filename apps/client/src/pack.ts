import './pack.css';
import type { Card } from '@pixel-pitch/sim';
import { playerCard } from './card.ts';
import { h } from './dom.ts';
import { logo } from './logo.ts';
import { GAME_NAME } from './name.ts';

export interface Pull { card: Card; team: number; rare: boolean; /** Shown when the card is turned over. */ note?: string }
interface Bit { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string }
const SLICES = 26;

/** Tear a foil pack open by dragging across the top, then turn over the cards inside. */
export function ripPack(root: HTMLElement, pulls: readonly Pull[], kind: string, done: () => void) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = h('canvas', { class: 'sparks', 'aria-hidden': 'true' }), g = canvas.getContext('2d')!;
  const slices = Array.from({ length: SLICES }, (_, i) => h('i', { class: 'foil', style: `background-position:${(i / SLICES) * 100}% 0` }));
  const pack = h('div', { class: `pack ${kind.toLowerCase()}`, 'aria-hidden': 'true' }, h('div', { class: 'body foil' }, logo(92), h('b', {}, GAME_NAME), h('span', {}, `${kind} pack, ${pulls.length} players`)), h('div', { class: 'mouth' }), h('div', { class: 'lid' }, ...slices));
  const say = h('p', { role: 'status' }, 'Drag across the top to rip it open'), auto = h('button', { type: 'button' }, 'Rip it open');
  const hint = h('div', { class: 'hint' }, say, auto), hand = h('div', { class: 'hand' });
  const scene = h('section', { class: 'rip', 'aria-label': 'Pack opening' }, pack, hand, canvas, hint);
  root.replaceChildren(scene);

  let bits: Bit[] = [], torn = 0, open = false, alive = true, last = performance.now();
  const fit = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  fit(); addEventListener('resize', fit);
  const burst = (x: number, y: number, n: number, power: number) => {
    if (calm) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = power * (0.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.6, life: 0.5 + Math.random() * 0.8, size: 2 + Math.floor(Math.random() * 3) * 2, color: ['#ffd23f', '#ffffff', '#4d67dd', '#fff6c8'][i % 4]! }); }
  };
  const frame = (now: number) => {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    g.clearRect(0, 0, canvas.width, canvas.height);
    bits = bits.filter((b) => (b.life -= dt) > 0);
    for (const b of bits) { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = Math.min(1, b.life * 2); g.fillStyle = b.color; g.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size); }
    g.globalAlpha = 1;
    if (!open && !calm) scene.style.setProperty('--shine', `${50 + Math.sin(now / 900) * 50}%`);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  /** Peels the strip up to `to`, from 0 to 1. It only ever goes forward, like real foil. */
  const tear = (to: number) => {
    if (open || to <= torn) return;
    const box = pack.getBoundingClientRect(), before = Math.floor(torn * SLICES);
    torn = Math.min(1, to);
    pack.classList.add('torn'); pack.style.setProperty('--open', String(torn));
    slices.forEach((s, i) => { const p = Math.min(1, Math.max(0, torn * SLICES - i) / 7); s.style.transform = `translateY(${-p * p * 46}px) rotateX(${p * 150}deg) rotate(${p * (i % 2 ? 9 : -7)}deg)`; });
    for (let i = before; i < Math.floor(torn * SLICES); i++) burst(box.left + (i / SLICES) * box.width, box.top + box.height * 0.13, 5, 170);
    if (torn >= 1) reveal();
  };
  const reveal = () => {
    open = true;
    const box = pack.getBoundingClientRect();
    burst(box.left + box.width / 2, box.top + box.height * 0.2, 130, 520);
    slices.forEach((s, i) => { s.style.transition = 'transform .7s ease-out, opacity .7s'; s.style.transform = `translate(${(i - SLICES / 2) * 26}px, ${-160 - (i % 5) * 50}px) rotate(${i * 47}deg)`; s.style.opacity = '0'; });
    pack.classList.add('go');
    auto.remove();
    // The best card waits until last.
    const order = pulls.slice().sort((a, b) => a.card.rating - b.card.rating);
    let left = order.length;
    hand.replaceChildren(...order.map((pull, n) => {
      const flip = h('button', { type: 'button', class: pull.rare ? 'flip rare' : 'flip', style: `--n:${n};--lean:${(n - 1) * 14}deg`, 'aria-label': `Turn over card ${n + 1}`, onclick: () => {
        if (flip.classList.contains('up')) return;
        flip.classList.add('up'); flip.setAttribute('aria-label', `${pull.card.name}, skill ${pull.card.rating} of 10`);
        say.textContent = `${pull.rare ? `${pull.card.name}! A rare one.` : `You got ${pull.card.name}.`} ${pull.note ?? ''}`.trim();
        const r = flip.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, pull.rare ? 110 : 26, pull.rare ? 480 : 220);
        if (--left === 0) { const again = h('button', { type: 'button', onclick: close }, 'Done'); hint.append(again); again.focus({ preventScroll: true }); }
      } }, h('span', { class: 'turn' }, h('span', { class: 'side back' }, logo(64)), h('span', { class: 'side front' }, playerCard(pull.card, pull.team))));
      return flip;
    }));
    say.textContent = 'Tap each card to turn it over';
    setTimeout(() => { hand.classList.add('out'); hand.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); }, calm ? 0 : 260);
  };
  const close = () => { alive = false; removeEventListener('resize', fit); done(); };

  let from: number | null = null;
  pack.addEventListener('pointerdown', (e) => { if (open) return; pack.setPointerCapture(e.pointerId); from = e.clientX; });
  pack.addEventListener('pointermove', (e) => { if (from === null) return; const w = pack.clientWidth; tear(Math.abs(e.clientX - from) / (w * 0.85)); });
  const drop = () => { from = null; };
  pack.addEventListener('pointerup', drop); pack.addEventListener('pointercancel', drop);
  auto.addEventListener('click', () => {
    auto.disabled = true;
    if (calm) { tear(1); return; }
    const t0 = performance.now(), start = torn;
    const pull = (now: number) => { if (open) return; const k = Math.min(1, (now - t0) / 620); tear(Math.max(0.001, start + (1 - start) * k * k)); requestAnimationFrame(pull); };
    requestAnimationFrame(pull);
  });
  auto.focus({ preventScroll: true });
}
