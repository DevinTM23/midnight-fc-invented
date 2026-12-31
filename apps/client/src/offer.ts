import { canSpare, takeOffer, TEAMS } from '@pixel-pitch/sim';
import { openCard } from './card.ts';
import { h } from './dom.ts';
import type { Actions } from './home.ts';
import { holder, teamOf } from './mode.ts';
import { save } from './save.ts';

/** A bid for one of your players, with buttons to answer it. Null when nobody is asking. */
export function offerBox(on: Actions, redraw: () => void): HTMLElement | null {
  const c = holder(), o = c?.offer, p = o && c.squad.find((x) => x.id === o.player);
  if (!c || !o || !p || !canSpare(c, p.id)) return null;
  const answer = (yes: boolean) => () => { if (yes) { takeOffer(c); on.drop(); } else c.offer = null; save.store(); redraw(); };
  // Letting a star or a starter go asks twice.
  const big = p.rating >= 8 || c.lineup.includes(p.id);
  const accept = h('button', { type: 'button', onclick: () => {
    if (big && accept.dataset.sure === undefined) { accept.dataset.sure = ''; accept.className = 'danger'; accept.textContent = `Sell ${p.name}? Tap again`; return; }
    answer(true)();
  } }, `Accept ${o.price} coins`);
  return h('div', { class: 'bid', role: 'status' },
    h('p', {}, h('b', {}, `${TEAMS[o.team]!.name} want ${p.name}. `), `They will pay ${o.price} coins. The offer is open for ${o.left} more ${o.left === 1 ? 'match' : 'matches'}.`),
    h('div', {}, accept, h('button', { type: 'button', class: 'quiet', onclick: answer(false) }, 'Refuse'),
      h('button', { type: 'button', class: 'quiet', onclick: () => openCard(p, teamOf(p.id), () => {}) }, 'See card')));
}
