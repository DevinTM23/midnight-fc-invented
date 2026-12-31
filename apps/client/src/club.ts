import { clubEleven, createClub, DIVISION_MATCHES, moveOf, openPack, PACKS, PROMOTE, TEAMS, type PackId } from '@pixel-pitch/sim';
import { h } from './dom.ts';
import { stars, swatch, type Actions } from './home.ts';
import { ctx } from './mode.ts';
import { offerBox } from './offer.ts';
import { ripPack } from './pack.ts';
import { save } from './save.ts';
import { OWN, sideOf } from './sides.ts';
import { purse } from './squad.ts';

const chance = (n: number) => (n >= 0.01 ? `${Math.round(n * 100)}%` : `1 in ${Math.round(1 / n).toLocaleString('en-US')}`);
const NEWS = { up: 'Promoted! You move up a division.', stay: 'You stay in this division for another five matches.', down: 'Relegated. You drop a division.', champion: 'You won Division 1! Champions!' } as const;

/** The pack club: build a team from nothing with the cards you pull. */
export function renderPacks(root: HTMLElement, on: Actions) {
  const c = save.club;
  if (!c) {
    root.replaceChildren(h('h1', {}, 'Pack club'), h('p', {}, 'Build a club from nothing. You start with weak players and can only play the cards you pull. Win matches, earn coins, rip packs, train your players and climb from Division 10 to Division 1.'),
      h('p', {}, 'This is separate from your season team, with its own coins.'),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'quiet', onclick: () => on.go('home') }, 'Back'),
        h('button', { type: 'button', id: 'club-start', onclick: () => { save.club = createClub(crypto.getRandomValues(new Uint32Array(1))[0]!, `${save.profile?.name ?? 'My'} FC`); save.store(); on.go('club-home'); } }, 'Start my club')));
    return;
  }
  const e = clubEleven(c), them = TEAMS[c.opponent]!, news = ctx.news;
  ctx.news = null;
  const rip = (id: PackId) => {
    const got = openPack(c, id);
    if (!got) return;
    on.drop(); save.store();
    document.body.dataset.screen = 'ripping';
    ripPack(document.getElementById('ripping')!, got.map((p) => ({ card: p.card, team: p.team < 0 ? OWN : p.team, rare: p.kid || p.card.rating >= 7 || moveOf(p.card) !== null, note: p.duplicate ? `You already have them. Sold for ${p.coins} coins.` : p.coins ? `Your squad is full. Sold for ${p.coins} coins.` : p.kid ? 'A wonderkid!' : '' })), PACKS[id].name,
      () => { document.getElementById('ripping')!.replaceChildren(); on.go('club-home'); });
  };
  root.replaceChildren(
    h('div', { class: 'head' }, h('h1', {}, sideOf(OWN).name), purse(c)),
    news ? h('p', { class: 'news', role: 'status' }, NEWS[news]) : h('span'),
    offerBox(on, () => { renderPacks(root, on); root.querySelector<HTMLElement>('#club-play')?.focus({ preventScroll: true }); }) ?? h('span'),
    h('div', { class: 'duo' },
      h('div', { class: 'panel' }, h('h2', {}, `Division ${c.division}`), h('p', {}, `${c.points} points from ${c.played} of ${DIVISION_MATCHES} matches. ${c.points >= PROMOTE ? 'You have done enough to go up.' : `${PROMOTE} points takes you up.`}`),
        h('p', {}, 'Next: ', swatch(c.opponent), them.name), h('button', { type: 'button', id: 'club-play', onclick: () => on.play('club') }, on.resumable() === 'club' ? 'Resume match' : 'Play match')),
      h('div', { class: 'panel' }, h('h2', {}, 'Your team'), h('dl', { class: 'rows' }, ...([['Attack', e.attack], ['Defense', e.defense], ['Keeper', e.keeper]] as const).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, stars(Math.round(v)))))),
        h('p', {}, `${c.squad.length} cards. Won ${c.record.won}, drawn ${c.record.drawn}, lost ${c.record.lost}.`), h('button', { type: 'button', class: 'quiet', onclick: () => on.go('squad') }, 'My cards'))),
    h('div', { class: 'packs' }, ...(Object.keys(PACKS) as PackId[]).map((id) => {
      const p = PACKS[id];
      return h('div', { class: `offer ${id}` }, h('h2', {}, `${p.name} pack`), h('p', {}, '3 players'),
        h('details', {}, h('summary', {}, 'Chances per card'), h('dl', { class: 'rows' }, ...p.odds.filter((o) => o.chance > 0).map((o) => h('div', {}, h('dt', {}, `${o.from / 2}${o.to > o.from ? ` to ${o.to / 2}` : ''} stars`), h('dd', {}, chance(o.chance * (1 - p.kid))))), h('div', {}, h('dt', {}, 'Wonderkid'), h('dd', {}, chance(p.kid))))),
        h('button', { type: 'button', disabled: c.coins < p.price, 'aria-label': `Open a ${p.name} pack for ${p.price} coins`, onclick: () => rip(id) }, c.coins < p.price ? `Needs ${p.price} coins` : `Open for ${p.price} coins`));
    })),
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'quiet', onclick: () => on.go('home') }, 'Back to season'), h('button', { type: 'button', class: 'quiet', onclick: on.practice }, 'Practice')));
}
