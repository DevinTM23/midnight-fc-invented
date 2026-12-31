import { shortName, type Card } from '@pixel-pitch/sim';
import type { Dress } from './athlete.ts';
import { isShow, type Pick } from './celebrations.ts';
import { byId, h } from './dom.ts';
import { faceOf, facePatch } from './faces.ts';
import { playReel, type Reel } from './reel.ts';
import { HAIR, SKIN, type Kit } from './sprites.ts';

/** A player's kit, build and face for the 3D scenes. */
export const dress = (c: Card, kit: Kit): Dress => { const f = faceOf(c); return { shirt: kit.shirt, shorts: kit.shorts, skin: SKIN[f.skin - 1]!, hair: f.style === 9 ? SKIN[f.skin - 1]! : HAIR[f.hair]!, face: facePatch(c, kit), style: f.style, name: shortName(c.name), number: c.no }; };
/** Shows the scorer celebrating, alone, with props, or with the whole attack, as `pick` says. Tap or press any key to skip. `done` always runs, once. */
export async function cheer(scorer: Card, mates: readonly Card[], kit: Kit, score: string, pick: Pick, done: () => void) {
  const root = byId('cheer'), canvas = h('canvas', { 'aria-hidden': 'true' });
  root.replaceChildren(canvas, h('div', { class: 'title', role: 'status' }, h('h1', {}, `GOAL! ${shortName(scorer.name)}`), h('p', {}, score)), h('button', { type: 'button', class: 'quiet', onclick: () => finish() }, 'Skip celebration'));
  let over = false, scene: Reel | null = null;
  const fit = () => scene?.resize();
  const key = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey || e.altKey) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) finish(); };
  const finish = () => { if (over) return; over = true; clearTimeout(patience); removeEventListener('resize', fit); removeEventListener('keydown', key, true); scene?.dispose(); root.replaceChildren(); root.hidden = true; done(); };
  // A slow or missing 3D scene must never hold up the match.
  const patience = setTimeout(finish, 2500);
  addEventListener('resize', fit); addEventListener('keydown', key, true); canvas.addEventListener('pointerdown', finish);
  try {
    const m = await import('./celebrate3d.ts');
    if (over) return;
    scene = m.celebration(canvas, pick.kind, pick.team, dress(scorer, kit), mates.slice(0, pick.team || isShow(pick.kind) ? 5 : 3).map((c) => dress(c, kit)), [kit.shirt, kit.shorts]);
    scene.resize(); clearTimeout(patience);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, end = calm ? 1.6 : isShow(pick.kind) ? m.SHOW_SECONDS : m.PARTY_SECONDS;
    root.style.setProperty('--fade', '0');
    playReel(scene, end, (t) => { root.hidden = false; root.style.setProperty('--fade', String(Math.max(0, (t - end + 0.2) / 0.2))); }, () => over, finish, calm ? (isShow(pick.kind) ? 3.4 : 2) : undefined);
  } catch { finish(); }
}

/** Fetches the 3D code ahead of the first goal, so nothing has to load at the big moment. */
export const readyCheer = () => { void import('./celebrate3d.ts').catch(() => {}); };
