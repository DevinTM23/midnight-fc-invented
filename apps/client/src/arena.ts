import { byId, h } from './dom.ts';
import { playReel, type Reel } from './reel.ts';
import type { Ground } from './stadiums.ts';

/** Flies over and into a stadium before kick-off. Click or press any key to skip. */
export async function showGround(g: Ground, line: string, done: () => void) {
  const root = byId('arena'), canvas = h('canvas', { 'aria-hidden': 'true' });
  root.replaceChildren(canvas, h('div', { class: 'title', role: 'status' }, h('h1', {}, g.name), h('p', {}, `${g.city}. ${line}`)), h('button', { type: 'button', class: 'quiet', onclick: () => finish() }, 'Skip stadium'));
  document.body.dataset.screen = 'arena';
  let over = false, scene: Reel | null = null;
  const fit = () => scene?.resize();
  const key = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); finish(); } };
  const finish = () => { if (over) return; over = true; clearTimeout(patience); removeEventListener('resize', fit); removeEventListener('keydown', key); canvas.removeEventListener('pointerdown', finish); scene?.dispose(); root.replaceChildren(); done(); };
  // Never hold up a match: if 3D is slow or missing, just kick off.
  const patience = setTimeout(finish, 3000);
  addEventListener('resize', fit); addEventListener('keydown', key); canvas.addEventListener('pointerdown', finish);
  try {
    const m = await import('./stadium3d.ts');
    if (over) return;
    scene = m.stadium(canvas, g); scene.resize(); clearTimeout(patience);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, end = calm ? 2 : m.FLIGHT;
    const title = root.querySelector('h1')!, note = root.querySelector('p')!;
    // Name the city from space, then the ground; clouds cover the switch between the two.
    const say = (t: number) => { const far = !calm && t < m.SPACE, [a, b] = far ? [g.city, g.country] : [g.name, `${g.city}. ${line}`]; if (title.textContent !== a) { title.textContent = a; note.textContent = b; } };
    playReel(scene, end, (t) => { say(t); const mist = calm ? 0 : Math.max(0, 1 - Math.abs(t - m.SPACE) / 0.42); root.style.setProperty('--mist', String(Math.min(1, mist * 1.35))); root.style.setProperty('--fade', String(Math.max(0, 1 - t / 0.35, (t - end + 0.3) / 0.3))); }, () => over, finish, calm ? m.SPACE + 2.2 : undefined);
  } catch { finish(); }
}
