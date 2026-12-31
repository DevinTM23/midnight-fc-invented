import {
  shapeOf, canSpare, eleven, POSITIONS, potentialRange, roomFor, scout, SCOUT_COST, sell, sellPrice, sign, signCost, start, train, trainCost, type Card, type Holder, type Position,
} from '@pixel-pitch/sim';
import { openCard, playerCard, type CardAction } from './card.ts';
import { h } from './dom.ts';
import { coin, stars, type Actions } from './home.ts';
import { ctx, holder, homeOf, teamOf } from './mode.ts';
import { save } from './save.ts';
import { OWN, sideOf } from './sides.ts';

const GROUPS: Record<Position, string> = { GK: 'Goalkeepers', DF: 'Defenders', MF: 'Midfielders', FW: 'Forwards' };
const half = (n: number) => String(n / 2);
export const purse = (c: Holder) => h('span', { class: 'purse' }, coin(), h('b', {}, c.coins));
const price = (n: number) => [coin(), ` ${n}`];

export function renderSquad(root: HTMLElement, on: Actions) {
  const c = holder();
  if (!c) return;
  /** What you can do with one of your players, worked out fresh each time their card redraws. */
  const actions = (p: Card, close: () => void) => (): CardAction[] => {
    const list: CardAction[] = [], cost = trainCost(p), change = (run: () => unknown) => () => { if (run()) { on.drop(); save.store(); } };
    if (!c.lineup.includes(p.id)) list.push({ label: 'Put in the team', run: change(() => start(c, p.id)) });
    list.push(p.rating >= p.potential ? { label: 'At their best', disabled: true, quiet: true, run: () => {} }
      : { label: c.coins < cost ? `Train: needs ${cost} coins` : `Train for ${cost} coins`, disabled: c.coins < cost, run: change(() => train(c, p.id)) });
    list.push(canSpare(c, p.id) ? { label: `Sell for ${sellPrice(p)} coins`, quiet: true, ask: `Sell for ${sellPrice(p)}? Tap again`, run: () => { if (sell(c, p.id)) { on.drop(); save.store(); close(); } } }
      : { label: 'Cannot sell: you need them', disabled: true, quiet: true, run: () => {} });
    return list;
  };
  const card = (p: Card) => {
    const starting = c.lineup.includes(p.id);
    return h('button', { type: 'button', class: starting ? 'pick on' : 'pick', 'data-id': p.id, 'aria-label': `Player card for ${p.name}${starting ? ', in the team' : ''}`, onclick: () => {
      const y = root.querySelector('.scroll')!.scrollTop;
      const dialog = openCard(p, teamOf(p.id), () => { renderSquad(root, on); root.querySelector('.scroll')!.scrollTop = y; root.querySelector<HTMLElement>(`[data-id="${p.id}"]`)?.focus({ preventScroll: true }); }, actions(p, () => dialog.close()));
    } }, starting ? h('span', { class: 'tag' }, 'In the team') : null, playerCard(p, teamOf(p.id)));
  };
  const e = eleven(c.squad, c.lineup, shapeOf(c)), name = ctx.mode === 'club' ? sideOf(OWN).name : sideOf(save.career!.me).name;
  root.replaceChildren(
    h('div', { class: 'head' }, h('h1', {}, `${name} squad`), purse(c)),
    h('p', {}, `Attack ${half(Math.round(e.attack))}, defense ${half(Math.round(e.defense))}, keeper ${half(e.keeper)} out of 5. Tap a card to train, sell or play someone.`),
    h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Players' }, ...POSITIONS.map((pos) => h('section', {}, h('h2', {}, GROUPS[pos]),
      h('div', { class: 'cardwall' }, ...c.squad.filter((p) => p.pos === pos).sort((a, b) => Number(c.lineup.includes(b.id)) - Number(c.lineup.includes(a.id)) || b.rating - a.rating).map(card))))),
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'quiet', onclick: () => on.go(homeOf()) }, 'Back'), h('button', { type: 'button', class: 'quiet', onclick: () => on.go('formation') }, 'Formation'), ctx.mode === 'club' ? null : h('button', { type: 'button', class: 'quiet', onclick: () => on.go('market') }, 'Buy or swap'), h('button', { type: 'button', class: 'quiet', onclick: () => on.go('players') }, 'All player cards'),
      ctx.mode === 'club' ? h('button', { type: 'button', onclick: () => on.go('club-home') }, 'Open packs') : h('button', { type: 'button', onclick: () => on.go('scout') }, 'Scout for players')));
}

export function renderScout(root: HTMLElement, on: Actions) {
  const c = save.career;
  if (!c) return;
  const full = c.squad.length >= roomFor(c);
  const again = () => { save.store(); renderScout(root, on); root.querySelector<HTMLElement>('button:not(:disabled)')?.focus(); };
  root.replaceChildren(
    h('div', { class: 'head' }, h('h1', {}, 'Scouting'), purse(c)),
    h('p', {}, 'Your scouts look for unknown youngsters. They can judge how good someone is now, but only guess how good they could become. Sign them, train them, and hope for a star.'),
    c.prospects.length ? h('div', { class: 'prospects' }, ...c.prospects.map((p) => {
      const cost = signCost(p), [lo, hi] = potentialRange(p);
      return h('div', { class: 'prospect' }, playerCard(p, c.me), h('h2', { class: 'hide' }, p.name),
        h('dl', {}, h('div', {}, h('dt', {}, 'Now'), h('dd', {}, stars(p.rating))), h('div', {}, h('dt', {}, 'Could reach'), h('dd', {}, lo === hi ? half(hi) : `${half(lo)} to ${half(hi)}`))),
        h('button', { type: 'button', disabled: full || c.coins < cost, 'aria-label': `Sign ${p.name} for ${cost} coins`, onclick: () => { if (sign(c, p.id)) again(); } }, 'Sign ', ...price(cost)));
    })) : h('p', { class: 'big' }, 'No reports yet.'),
    full ? h('p', { class: 'warn' }, `Your squad is full at ${roomFor(c)}. Sell someone first.`) : c.coins < SCOUT_COST ? h('p', { class: 'warn' }, 'Not enough coins. Win matches to earn more.') : h('span'),
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'quiet', onclick: () => on.go('home') }, 'Back'), h('button', { type: 'button', class: 'quiet', onclick: () => on.go('squad') }, 'Go to squad'),
      h('button', { type: 'button', disabled: c.coins < SCOUT_COST, onclick: () => { if (scout(c)) again(); } }, c.prospects.length ? 'Send scouts again ' : 'Send scouts ', ...price(SCOUT_COST))));
}
