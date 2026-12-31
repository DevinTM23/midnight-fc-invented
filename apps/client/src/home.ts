import {
  careerMatch, COMPS, createCareer, createCup, CUP_SIZES, cupMatch, isKnockout, leagueTable, myEleven, myMatches, nextSeason, position,
  qualifyLine, roundName, standings, strength, TEAMS, TITLE_COINS, teamsIn, winnerOf, type Career, type CompId, type Cup, type CupRules, type Row,
} from '@pixel-pitch/sim';
import { h } from './dom.ts';
import { logo } from './logo.ts';
import { GAME_NAME } from './name.ts';
import { offerBox } from './offer.ts';
import { MAX_SLOTS, save } from './save.ts';

export type Playing = 'career' | 'cup' | 'club' | 'versus';
/** The menu screens. Each function fills its section from the saved game. */
export interface Actions {
  go: (screen: string) => void;
  play: (what: Playing) => void;
  settings: () => void;
  practice: () => void;
  resumable: () => Playing | null;
  /** Forgets a half-played match, because its season or tournament is changing. */
  drop: () => void;
}
const team = (id: number) => TEAMS[id]!;
/** A gold coin. The number beside it carries the meaning. */
export const coin = () => h('i', { class: 'coin', role: 'img', 'aria-label': 'Coins' });
export const swatch = (id: number) => h('span', { class: 'swatch', style: `background:linear-gradient(${team(id).shirt} 62%, ${team(id).shorts} 62%)`, 'aria-hidden': 'true' });
export const stars = (n: number) => {
  const full = Math.floor(n / 2), half = n % 2;
  return h('span', { class: 'stars', role: 'img', 'aria-label': `${n / 2} of 5 stars` },
    h('b', {}, '\u2605'.repeat(full)), half ? h('b', { class: 'half' }, '\u2605') : null, '\u2605'.repeat(5 - full - half));
};
/** One line on how far a career has got. */
export function progress(c: Career): string {
  const at = c.stage === 'league' ? (c.league.round ? `${ordinal(position(c))} after ${c.league.round} of 10` : 'about to start')
    : c.stage === 'cup' ? `${c.cup!.rules.name} ${roundName(c.cup!, c.cup!.round).toLowerCase()}` : 'season finished';
  return `season ${c.season}, ${at}`;
}
const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]!;

function table(rows: Row[], me: number, line = 0, from = 0): HTMLElement {
  return h('table', {},
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, '#'), h('th', { scope: 'col', class: 'name' }, 'Team'),
      ...[['P', 'Played'], ['W', 'Won'], ['D', 'Drawn'], ['L', 'Lost'], ['GD', 'Goal difference'], ['Pts', 'Points']].map(([s, full]) => h('th', { scope: 'col', title: full! }, s!)))),
    h('tbody', {}, ...rows.map((r, i) => h('tr', { class: [r.team === me ? 'me' : '', from + i + 1 === line ? 'line' : ''].join(' ').trim() || null },
      h('td', {}, from + i + 1), h('td', { class: 'name' }, swatch(r.team), team(r.team).name),
      h('td', {}, r.played), h('td', {}, r.won), h('td', {}, r.drawn), h('td', {}, r.lost), h('td', {}, r.for - r.against), h('td', {}, r.points)))));
}

export function renderHome(root: HTMLElement, on: Actions) {
  const c = save.career;
  if (!c) return;
  const next = careerMatch(c), t = team(c.me), e = myEleven(c), rows = leagueTable(c), place = position(c);
  const matches = myMatches(c), at = matches.findIndex((m) => !m.score);
  const line = qualifyLine(c.me);
  const goal = t.comp === 'NAT' ? 'Top 4 reach the Globe Cup' : t.comp === 'USA' ? 'Top 8 reach the Star Cup' : 'Top 4: Crown Cup. 5th to 7th: Shield Cup';

  const strip = h('ol', { class: 'strip', tabindex: '0', 'aria-label': 'Your matches this season' },
    ...matches.map((m, i) => h('li', { class: i === at ? 'next' : m.won === true ? 'won' : m.won === false ? 'lost' : m.score ? 'drew' : null, 'aria-current': i === at ? 'true' : null },
      h('span', { class: 'round' }, m.round), h('span', { class: 'opp' }, `${m.home ? 'vs' : 'at'} ${team(m.opponent).name}`), h('i', { 'aria-hidden': 'true' }),
      h('span', { class: 'res' }, m.score ? `${m.won === true ? 'W' : m.won === false ? 'L' : 'D'} ${m.score[0]}-${m.score[1]}` : i === at ? 'Next' : '\u00a0'))),
    c.stage === 'league' ? h('li', { class: 'later' }, h('span', { class: 'round' }, 'After that'), h('span', { class: 'opp' }, t.comp === 'NAT' ? 'Globe Cup' : t.comp === 'USA' ? 'Star Cup' : 'European cup'), h('i', { 'aria-hidden': 'true' }), h('span', { class: 'res' }, '\u00a0')) : null);

  // Table: a window of five rows around the player, or their cup group.
  let panel: HTMLElement;
  const cup = c.cup;
  if (cup && c.stage === 'cup') {
    const g = cup.groups.findIndex((x) => x.includes(c.me));
    const r = g >= 0 && !isKnockout(cup, cup.round) ? standings(cup, g) : [];
    const p = r.findIndex((x) => x.team === c.me), from = Math.max(0, Math.min(p - 2, r.length - 5));
    panel = h('div', {}, h('h2', {}, cup.rules.name), r.length ? table(r.slice(from, from + 5), c.me, cup.rules.format === 'league' ? 24 : 2, from)
      : h('p', { class: 'big' }, roundName(cup, cup.round)));
  } else {
    const from = Math.max(0, Math.min(place - 3, rows.length - 5));
    panel = h('div', {}, h('h2', {}, c.league.name), table(rows.slice(from, from + 5), c.me, line, from));
  }
  panel.className = 'panel';
  panel.append(h('button', { type: 'button', class: 'link', onclick: () => on.go('tables') }, 'All tables and results'));

  const trophies = c.trophies.filter((x) => x.season === c.season).map((x) => x.name);
  const status = c.stage === 'done'
    ? trophies.length ? `You won the ${trophies.join(' and the ')}!`
      : cup?.champion != null ? `${team(cup.champion).name} won the ${cup.rules.name}.` : `You finished ${ordinal(place)} of ${rows.length}, outside the cup places.`
    : next ? `Next: ${next.home ? 'vs' : 'at'} ${team(next.opponent).name}. ${next.label}.` : '';
  const resume = on.resumable() === 'career';

  root.replaceChildren(
    h('div', { class: 'bar' }, h('span', { class: 'purse' }, coin(), h('b', {}, c.coins), h('span', { class: 'rec' }, `W${c.record.won} D${c.record.drawn} L${c.record.lost}`)), h('h1', {}, logo(40), GAME_NAME), h('span', {}, `Season ${c.season}`)),
    strip,
    h('div', { class: 'cols' }, offerBox(on, () => { renderHome(root, on); root.querySelector<HTMLElement>('#home-play')?.focus({ preventScroll: true }); }), panel,
      h('div', { class: 'panel club' }, h('h2', {}, swatch(c.me), t.name),
        h('dl', {}, ...([['Attack', e.attack], ['Defense', e.defense], ['Keeper', e.keeper]] as const).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, stars(Math.round(v)))))),
        h('p', { class: 'status', role: 'status' }, status), h('p', { class: 'goal' }, c.stage === 'league' ? goal : trophies.includes(c.league.name) ? `League champions! You earned ${TITLE_COINS} coins.` : ''))),
    h('div', { class: 'dock' },
      h('button', { type: 'button', class: 'quiet', onclick: on.settings }, 'Settings'),
      h('button', { type: 'button', class: 'quiet', onclick: () => on.go('club') }, 'My teams'),
      h('button', { type: 'button', class: 'quiet', onclick: () => on.go('squad') }, 'Squad'),
      h('button', { type: 'button', class: 'quiet', onclick: () => on.go('market') }, 'Transfers'),
      h('button', { type: 'button', class: 'gold', onclick: () => on.go('versus') }, '2 players'),
      h('button', { type: 'button', class: 'quiet', onclick: () => on.go('scout') }, 'Scout'),
      h('button', { type: 'button', class: 'gold', onclick: () => on.go('club-home') }, 'Packs'),
      h('button', { type: 'button', class: 'quiet', onclick: on.practice }, 'Practice'),
      h('button', { type: 'button', class: 'quiet', onclick: () => on.go('cup') }, 'Tournaments'),
      c.stage === 'done'
        ? h('button', { type: 'button', id: 'home-play', onclick: () => { nextSeason(c); save.store(); renderHome(root, on); root.querySelector<HTMLElement>('#home-play')?.focus(); } }, 'Next season')
        : h('button', { type: 'button', id: 'home-play', onclick: () => on.play('career') }, resume ? 'Resume match' : 'Play match')));
  const current = strip.children[Math.max(0, at < 0 ? matches.length - 1 : at)] as HTMLElement | undefined;
  if (current) strip.scrollLeft = current.offsetLeft - strip.clientWidth / 2 + current.clientWidth / 2;
}

/** Team picker, used at the start and to begin again with someone else. */
export function renderTeams(root: HTMLElement, on: Actions) {
  let comp: CompId = save.career ? team(save.career.me).comp : 'ENG', chosen: number | null = null;
  const draw = () => {
    const list = teamsIn(comp);
    const start = h('button', { type: 'button', id: 'team-start', disabled: chosen === null, onclick: () => {
      if (chosen === null) return;
      on.drop();
      save.addCareer(createCareer(newSeed(), chosen));
      on.go('home');
    } }, chosen === null ? 'Pick a team' : `Play as ${team(chosen).name}`);
    const picker = h('div', { class: 'teams', role: 'group', 'aria-label': 'Teams' }, ...list.map((t) =>
      h('button', { type: 'button', class: 'team', 'aria-pressed': String(t.id === chosen), onclick: () => { const y = root.querySelector('.teams')!.scrollTop; chosen = t.id; draw(); const box = root.querySelector('.teams')!; box.scrollTop = y; (box.children[list.indexOf(t)] as HTMLElement).focus({ preventScroll: true }); } },
        swatch(t.id), h('span', {}, t.name), stars(Math.round(strength(t.id) / 3)))));
    root.replaceChildren(
      h('h1', {}, 'Pick your team'),
      save.career ? h('p', {}, 'This starts a new career. Your other teams stay saved.') : h('p', {}, 'Any team can win it all. Big teams just find it easier.'),
      h('div', { class: 'tabs', role: 'group', 'aria-label': 'League' }, ...COMPS.filter((c) => c.pick).map((c) =>
        h('button', { type: 'button', class: 'tab', 'aria-pressed': String(c.id === comp), onclick: () => { comp = c.id; chosen = null; draw(); (root.querySelector('.tab[aria-pressed=true]') as HTMLElement).focus(); } }, c.name))),
      picker,
      h('div', { class: 'actions' }, save.career ? h('button', { type: 'button', class: 'quiet', onclick: () => on.go('club') }, 'Cancel') : h('span'), start));
  };
  draw();
}

/** Saved teams: carry on, start another, or delete one. */
export function renderClub(root: HTMLElement, on: Actions) {
  const p = save.profile;
  if (!p) return;
  const full = p.slots.length >= MAX_SLOTS;
  root.replaceChildren(
    h('h1', {}, `${p.name}'s teams`),
    h('ul', { class: 'saves scroll' }, ...p.slots.map((s) => {
      const c = s.career, name = team(c.me).name, current = s.id === p.active;
      const row = h('li', {},
        h('button', { type: 'button', class: 'save', 'aria-current': current ? 'true' : null, onclick: () => { if (!current) { on.drop(); save.open(s.id); } on.go('home'); } },
          h('b', {}, swatch(c.me), name), h('span', {}, progress(c)),
          h('span', {}, `W${c.record.won} D${c.record.drawn} L${c.record.lost}, ${c.trophies.length} ${c.trophies.length === 1 ? 'trophy' : 'trophies'}`)),
        h('button', { type: 'button', class: 'quiet small', 'aria-label': `Delete ${name}`, onclick: () => {
          row.replaceChildren(h('span', { class: 'warn' }, `Delete ${name}? Its season and trophies cannot be recovered.`),
            h('button', { type: 'button', class: 'danger small', onclick: () => { if (current) on.drop(); save.removeCareer(s.id); on.go(save.career ? 'club' : 'team'); } }, 'Delete'),
            h('button', { type: 'button', class: 'quiet small', onclick: () => renderClub(root, on) }, 'Keep'));
          row.querySelector<HTMLElement>('button:last-child')!.focus();
        } }, 'Delete'));
      return row;
    })),
    full ? h('p', { class: 'warn' }, `You have ${MAX_SLOTS} teams. Delete one to start another.`) : h('button', { type: 'button', id: 'new-team', onclick: () => on.go('team') }, 'Start a new team'),
    h('h2', {}, `${team(save.career!.me).name} trophies`),
    save.career!.trophies.length ? h('ul', { class: 'trophies' }, ...save.career!.trophies.slice().reverse().map((x) => h('li', {}, h('span', { class: 'cup-icon', 'aria-hidden': 'true' }), `${x.name}, season ${x.season}`)))
      : h('p', {}, 'None yet. Win your league or a cup.'),
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'quiet', onclick: () => on.go('home') }, 'Back'),
      h('button', { type: 'button', class: 'quiet', onclick: () => on.go('intro') }, 'How to play'),
      h('button', { type: 'button', class: 'quiet', onclick: () => on.go('login') }, 'Switch player')));
}

/** Groups and knockout rounds of any tournament. */
function cupView(cup: Cup): HTMLElement[] {
  const out: HTMLElement[] = [];
  const knock = [...new Set(cup.matches.filter((m) => isKnockout(cup, m.round)).map((m) => m.round))].reverse();
  for (const r of knock) out.push(h('section', {}, h('h2', {}, roundName(cup, r)), h('ul', { class: 'results' }, ...cup.matches.filter((m) => m.round === r).map((m) => {
    const w = winnerOf(m), side = (id: number) => h('span', { class: w === id ? 'win' : null }, team(id).name);
    return h('li', { class: m.a === cup.me || m.b === cup.me ? 'me' : null }, side(m.a),
      h('b', {}, m.score ? `${m.score[0]}-${m.score[1]}${m.pens ? ` (${m.pens[0]}-${m.pens[1]} pens)` : ''}` : 'v'), side(m.b));
  }))));
  const mine = cup.groups.findIndex((g) => g.includes(cup.me));
  const order = cup.groups.map((_, g) => g).sort((a, b) => Number(b === mine) - Number(a === mine) || a - b);
  for (const g of order) out.push(h('section', {}, h('h2', {}, cup.groups.length > 1 ? `Group ${String.fromCharCode(65 + g)}` : 'Table'),
    table(standings(cup, g), cup.me, cup.rules.format === 'league' ? 24 : 2)));
  return out;
}

export function renderTables(root: HTMLElement, on: Actions) {
  const c = save.career;
  if (!c) return;
  root.replaceChildren(h('h1', {}, 'Tables and results'),
    h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Tables and results' },
      ...(c.cup ? [h('h2', { class: 'cupname' }, c.cup.rules.name), ...cupView(c.cup)] : []),
      h('section', {}, h('h2', {}, c.league.name), table(leagueTable(c), c.me, qualifyLine(c.me)))),
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'quiet', onclick: () => on.go('home') }, 'Back')));
}

/** Your own tournament: the current one, or the form to make one. */
export function renderCup(root: HTMLElement, on: Actions, making = false) {
  const cup = save.cup;
  const back = h('button', { type: 'button', class: 'quiet', onclick: () => on.go('home') }, 'Back');
  if (cup && !making) {
    const m = cupMatch(cup);
    root.replaceChildren(h('h1', {}, cup.rules.name),
      h('p', { role: 'status' }, cup.champion !== null
        ? cup.champion === cup.me ? `You won it with ${team(cup.me).name}!` : `${team(cup.champion).name} won it.`
        : `${roundName(cup, m!.round)}: ${team(cup.me).name} against ${team(m!.a === cup.me ? m!.b : m!.a).name}.`),
      h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Tables and results' }, ...cupView(cup)),
      h('div', { class: 'actions' }, back, h('button', { type: 'button', class: 'quiet', onclick: () => renderCup(root, on, true) }, 'New tournament'),
        m ? h('button', { type: 'button', id: 'cup-play', onclick: () => on.play('cup') }, on.resumable() === 'cup' ? 'Resume match' : 'Play match') : null));
    return;
  }
  const option = (value: string | number, text: string, selected = false) => h('option', { value, selected }, text);
  let n = 0;
  const field = (label: string, control: HTMLElement, hint?: string) => {
    control.id = `make-${++n}`;
    return h('div', { class: hint ? 'field wide' : 'field' }, h('label', { for: control.id }, label), control, hint ? h('small', {}, hint) : null);
  };
  const name = h('input', { type: 'text', maxlength: '30', value: 'My Cup', autocomplete: 'off', spellcheck: 'false' });
  const me = h('select', {}, ...COMPS.map((c) => h('optgroup', { label: c.name }, ...teamsIn(c.id).map((t) => option(t.id, t.name, t.id === save.career?.me)))));
  const size = h('select', {}, ...CUP_SIZES.map((n) => option(n, `${n} teams`, n === 8)));
  const format = h('select', {}, option('knockout', 'Knockout'), option('groups', 'Groups, then knockout'));
  const draw = h('select', {}, option('random', 'Random draw'), option('seeded', 'Keep big teams apart'));
  const half = h('select', {}, option(45, 'Short'), option(75, 'Normal', true), option(120, 'Long'));
  const extra = h('select', {}, option('yes', 'Extra time, then penalties'), option('no', 'Straight to penalties'));
  const pool = h('select', {}, option('all', 'Clubs and countries'), ...COMPS.map((c) => option(c.id, c.name)));
  const picks = h('select', { multiple: true, size: '6' }, ...COMPS.map((c) => h('optgroup', { label: c.name }, ...teamsIn(c.id).map((t) => option(t.id, t.name)))));
  const error = h('p', { class: 'error', role: 'alert' });
  root.replaceChildren(h('h1', {}, 'Make a tournament'),
    h('form', { class: 'maker', novalidate: true, onsubmit: (e: Event) => {
      e.preventDefault();
      const rules: CupRules = {
        name: name.value.trim().slice(0, 30) || 'My Cup', size: Number(size.value), format: format.value as CupRules['format'],
        draw: draw.value as CupRules['draw'], halfSeconds: Number(half.value), extraTime: extra.value === 'yes',
      };
      const mine = Number(me.value), chosen = [...picks.selectedOptions].map((o) => Number(o.value)).filter((id) => id !== mine);
      if (chosen.length > rules.size - 1) { error.textContent = `Choose up to ${rules.size - 1} opponents for ${rules.size} teams. You have ${chosen.length}.`; return; }
      const from = pool.value === 'all' ? TEAMS.map((t) => t.id) : teamsIn(pool.value as CompId).map((t) => t.id);
      try { const made = createCup(newSeed(), rules, mine, chosen, from); if (on.resumable() === 'cup') on.drop(); save.cup = made; }
      catch { error.textContent = `There are not enough teams in ${pool.selectedOptions[0]!.text} for ${rules.size}. Pick a smaller size or more leagues.`; return; }
      save.store();
      renderCup(root, on);
      root.querySelector<HTMLElement>('#cup-play')?.focus();
    } },
      h('div', { class: 'fields' }, field('Name', name), field('Your team', me), field('Size', size), field('Format', format), field('Draw', draw), field('Half length', half), field('If level in a knockout', extra), field('Fill places from', pool),
        field('Choose opponents (optional)', picks, 'Hold Command or Ctrl to choose several. Empty places are filled at random.')),
      cup ? h('p', { class: 'warn' }, `This replaces ${cup.rules.name}.`) : null, error,
      h('div', { class: 'actions' }, cup ? h('button', { type: 'button', class: 'quiet', onclick: () => renderCup(root, on) }, 'Cancel') : back, h('button', { type: 'submit' }, 'Create tournament'))));
}
