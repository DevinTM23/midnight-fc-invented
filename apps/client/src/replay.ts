import type { Card } from '@pixel-pitch/sim';
import { dress } from './cheer.ts';
import { byId, h } from './dom.ts';
import { playReel, type Reel } from './reel.ts';
import type { Kit } from './sprites.ts';
import type { Tape } from './tape.ts';

/** Shows the attack that just ended again, in 3D. Tap or press any key to skip. `done` always runs, once. */
export async function showReplay(tape: Tape, people: readonly { card: Card; kit: Kit }[], colors: readonly [string, string], caption: string, done: () => void) {
  const root = byId('replay-view'), canvas = h('canvas', { 'aria-hidden': 'true' }), moments = tape.moments.slice(), roles = tape.roles.slice(), goal = tape.goal;
  const speed = h('p', {}, caption);
  root.replaceChildren(canvas, h('div', { class: 'title', role: 'status' }, h('h1', {}, 'Instant replay'), speed), h('span', { class: 'live', 'aria-hidden': 'true' }, 'REPLAY'), h('button', { type: 'button', class: 'quiet', onclick: () => finish() }, 'Skip replay'));
  root.style.setProperty('--one', colors[0]); root.style.setProperty('--two', colors[1]);
  let over = false, scene: Reel | null = null;
  const fit = () => scene?.resize();
  const key = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) finish(); };
  const finish = () => { if (over) return; over = true; clearTimeout(patience); removeEventListener('resize', fit); removeEventListener('keydown', key, true); scene?.dispose(); root.replaceChildren(); root.hidden = true; done(); };
  // A slow or missing 3D scene must never hold up the match.
  const patience = setTimeout(finish, 3000);
  addEventListener('resize', fit); addEventListener('keydown', key, true); canvas.addEventListener('pointerdown', finish);
  try {
    const m = await import('./replay3d.ts');
    if (over) return;
    const film = m.replay(canvas, moments, goal, people.map((p) => dress(p.card, p.kit)), roles, colors);
    scene = film; film.resize(); clearTimeout(patience);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, end = calm ? 2 : film.seconds;
    playReel(film, end, (t) => {
      root.hidden = false; const slow = !calm && t >= film.marks[1]!, text = slow ? `${caption} Slow motion.` : caption;
      if (speed.textContent !== text) speed.textContent = text;
      root.style.setProperty('--fade', String(calm ? 0 : Math.max(0, (t - end + 0.2) / 0.2)));
      // A stripe in club colors sweeps across at each change of angle.
      const cut = calm ? undefined : film.marks.find((q) => Math.abs(t - q) < 0.28); root.style.setProperty('--wipe', String(cut === undefined ? 2 : (t - cut) / 0.28));
    }, () => over, finish, calm ? film.marks.at(-1)! + 1.2 : undefined);
  } catch { finish(); }
}
