import { askPrice, canSpare, GIVE_MAX, judgeDeal, listings, makeDeal, nation, POSITIONS, swapValue, TEAMS, type Card, type DealProblem, type Listing, type Position } from '@pixel-pitch/sim';
import { playerCard, portrait } from './card.ts';
import { h } from './dom.ts';
import { coin, stars, type Actions } from './home.ts';
import { save } from './save.ts';
import { purse } from './squad.ts';

const PLURAL: Record<Position, string> = { GK: 'Goalkeepers', DF: 'Defenders', MF: 'Midfielders', FW: 'Forwards' };
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const PAGE = 40;
/** What the market shows. Kept while you look around, so coming back does not lose your place. */
const view = { club: -1, pos: '' as Position | '', name: '', afford: false, sort: 'rating' as 'rating' | 'price' | 'pace' };

/** Buy players from other clubs, for coins, for players, or for both. */
export function renderMarket(root: HTMLElement, on: Actions) {
  const c = save.career; if (!c) return;
  const back = h('div', { class: 'actions' }, h('button', { type: 'button', class: 'quiet', onclick: () => on.go('squad') }, 'Back to squad'));
  if (TEAMS[c.me]!.comp === 'NAT') { root.replaceChildren(h('div', { class: 'head' }, h('h1', {}, 'Transfers')), h('p', { class: 'big' }, 'Countries can only pick their own players, so there is nobody to buy. Start a club team to use the transfer market.'), back); return; }
  const list = h('div', { class: 'scroll market', tabindex: '0', role: 'region', 'aria-label': 'Players for sale' }), count = h('p', { role: 'status' });
  const all = listings(c, c.me);
  const fill = (most = PAGE) => {
    const want = plain(view.name.trim()), found = all.filter((l) => (view.club < 0 || l.team === view.club) && (!view.pos || l.card.pos === view.pos) && (!view.afford || l.price <= c.coins) && (!want || plain(l.card.name).includes(want)))
      .sort((a, b) => (view.sort === 'price' ? a.price - b.price : view.sort === 'pace' ? b.card.pace - a.card.pace || b.card.rating - a.card.rating : b.card.rating - a.card.rating || a.price - b.price) || a.card.name.localeCompare(b.card.name));
    count.textContent = found.length ? `${found.length} ${found.length === 1 ? 'player' : 'players'}. Clubs take coins, players, or a mix.` : 'Nobody matches. Try fewer filters.';
    list.replaceChildren(...found.slice(0, most).map((l) => h('div', { class: 'deal' }, portrait(l.card, l.team, 0.42), h('div', { class: 'info' }, h('b', {}, l.card.name), h('span', {}, `${PLURAL[l.card.pos].slice(0, -1)}, ${TEAMS[l.team]!.name}, age ${l.card.age}`), h('span', {}, stars(l.card.rating), ` Pace ${l.card.pace}`)),
      h('button', { type: 'button', 'aria-label': `Make a deal for ${l.card.name}, asking ${l.price} coins`, class: l.price > c.coins ? 'quiet' : null, onclick: () => negotiate(l, on, () => renderMarket(root, on)) }, coin(), ` ${l.price}`))),
      ...(found.length > most ? [h('button', { type: 'button', class: 'quiet', onclick: () => { const y = list.scrollTop; fill(most + PAGE); list.scrollTop = y; } }, `Show ${Math.min(PAGE, found.length - most)} more`)] : []));
  };
  const clubs = h('select', { 'aria-label': 'Club', onchange: () => { view.club = Number(clubs.value); fill(); } }, h('option', { value: -1 }, 'All clubs'), ...TEAMS.filter((t) => t.comp !== 'NAT' && t.id !== c.me).sort((a, b) => a.name.localeCompare(b.name)).map((t) => h('option', { value: t.id, selected: t.id === view.club }, t.name)));
  const pos = h('select', { 'aria-label': 'Position', onchange: () => { view.pos = pos.value as Position | ''; fill(); } }, h('option', { value: '' }, 'All positions'), ...POSITIONS.map((p) => h('option', { value: p, selected: p === view.pos }, PLURAL[p])));
  const sort = h('select', { 'aria-label': 'Sort by', onchange: () => { view.sort = sort.value as typeof view.sort; fill(); } }, ...([['rating', 'Best first'], ['price', 'Cheapest first'], ['pace', 'Fastest first']] as const).map(([v, t]) => h('option', { value: v, selected: v === view.sort }, t)));
  const name = h('input', { type: 'search', 'aria-label': 'Player name', placeholder: 'Player name', maxlength: '40', value: view.name, oninput: () => { view.name = name.value; fill(); } });
  const afford = h('input', { type: 'checkbox', id: 'afford', checked: view.afford, onchange: () => { view.afford = afford.checked; fill(); } });
  root.replaceChildren(h('div', { class: 'head' }, h('h1', {}, 'Transfers'), purse(c)), h('div', { class: 'filters' }, name, clubs, pos, sort, h('label', { for: 'afford' }, afford, ' Can afford')), count, list, back);
  fill();
}

const SAY: Record<Exclude<DealProblem, 'value'>, string> = {
  gone: 'This player is already yours.', coins: 'You do not have that many coins.', players: `You can offer up to ${GIVE_MAX} players.`, room: 'Your squad is full. Include one of your players in the deal.', short: 'You would be left without enough players for your formation.',
};
/** The talks for one player: put coins and players on the table until the club agrees. */
function negotiate(l: Listing, on: Actions, done: () => void) {
  const c = save.career!, dialog = h('dialog', { class: 'talks', 'aria-label': `Deal for ${l.card.name}` }), give: number[] = []; let coins = Math.min(c.coins, l.price), signed: Card | null = null;
  const sum = () => give.reduce((n, id) => n + swapValue(c.squad.find((x) => x.id === id)!), 0);
  const draw = () => {
    if (signed) {
      dialog.replaceChildren(h('h1', {}, 'Deal done!'), h('div', { class: 'both' }, playerCard(signed, c.me)), h('p', { role: 'status' }, `${signed.name} has joined ${TEAMS[c.me]!.name}. Put them in the team from the formation screen.`), h('div', { class: 'actions' }, h('button', { type: 'button', class: 'quiet', onclick: () => dialog.close() }, 'Keep looking'), h('button', { type: 'button', onclick: () => { dialog.close(); on.go('formation'); } }, 'Go to formation')));
      return;
    }
    const j = judgeDeal(c, l, coins, give), offered = sum() + coins, club = TEAMS[l.team]!.name;
    const words = j.ok ? `${club} accept this offer.` : j.problem === 'value' ? `${club} want ${j.missing} more ${j.missing === 1 ? 'coin' : 'coins'}, or another player.` : SAY[j.problem as Exclude<DealProblem, 'value'>];
    const slider = h('input', { type: 'range', id: 'deal-coins', min: 0, max: Math.min(c.coins, l.price), step: 1, value: coins, oninput: () => { coins = Number(slider.value); update(); } });
    const offer = h('button', { type: 'button', id: 'deal-go', disabled: !j.ok, onclick: () => { const got = makeDeal(c, c.me, { team: l.team, name: l.card.name, nat: l.card.nat }, coins, give); if (!got) return; signed = got; on.drop(); save.store(); draw(); dialog.querySelector<HTMLElement>('button:last-child')?.focus(); } }, 'Make the deal');
    const status = h('p', { role: 'status', class: j.ok ? 'yes' : 'no' }, words), meter = h('i', { class: 'meter', 'aria-hidden': 'true' }, h('b', { style: `width:${Math.min(100, (offered / l.price) * 100)}%` })), out = h('output', { for: 'deal-coins' }, `${coins} coins`);
    // Dragging only touches the numbers, so the slider keeps hold.
    const update = () => { const k = judgeDeal(c, l, coins, give); out.textContent = `${coins} coins`; (meter.firstChild as HTMLElement).style.width = `${Math.min(100, ((sum() + coins) / l.price) * 100)}%`; status.textContent = k.ok ? `${club} accept this offer.` : k.problem === 'value' ? `${club} want ${k.missing} more ${k.missing === 1 ? 'coin' : 'coins'}, or another player.` : SAY[k.problem as Exclude<DealProblem, 'value'>]; status.className = k.ok ? 'yes' : 'no'; offer.disabled = !k.ok; };
    const mine = c.squad.slice().sort((a, b) => swapValue(b) - swapValue(a));
    dialog.replaceChildren(h('h1', {}, `Deal for ${l.card.name}`), h('div', { class: 'both' }, playerCard(l.card, l.team), h('div', { class: 'table' },
      h('p', {}, `${club} are asking for `, h('b', {}, `${l.price} coins`), `. You have ${c.coins}.`), h('label', { for: 'deal-coins' }, 'Your coins ', out), slider,
      h('h2', {}, `Your players in the deal (up to ${GIVE_MAX})`), h('div', { class: 'mine', role: 'group', 'aria-label': 'Your players' }, ...mine.map((p) => { const on2 = give.includes(p.id), stuck = !on2 && (give.length >= GIVE_MAX || (!canSpare(c, p.id) && p.pos !== l.card.pos));
        return h('button', { type: 'button', class: 'sub', 'data-id': p.id, disabled: stuck, 'aria-pressed': String(on2), onclick: () => { if (on2) give.splice(give.indexOf(p.id), 1); else give.push(p.id); coins = Math.min(c.coins, Math.max(0, l.price - sum())); const y = dialog.querySelector('.mine')!.scrollTop; draw(); dialog.querySelector('.mine')!.scrollTop = y; dialog.querySelector<HTMLElement>(`[data-id="${p.id}"]`)?.focus({ preventScroll: true }); } }, portrait(p, c.me, 0.3), h('span', { class: 'who' }, p.name), h('span', { class: 'pos' }, `${p.pos}${c.lineup.includes(p.id) ? ', starts' : ''}`), h('span', { class: 'worth' }, `worth ${swapValue(p)}`)); })))),
      meter, status, h('div', { class: 'actions' }, h('button', { type: 'button', class: 'quiet', onclick: () => dialog.close() }, 'Walk away'), offer));
  };
  draw(); void nation; void askPrice; dialog.addEventListener('close', () => { dialog.remove(); done(); }); document.body.append(dialog); dialog.showModal();
}
