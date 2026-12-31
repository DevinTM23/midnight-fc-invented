import { TEAMS } from '@pixel-pitch/sim';
import { byId, h } from './dom.ts';
import { progress, renderClub, renderCup, renderHome, renderTables, renderTeams, type Actions } from './home.ts';
import { renderPlayers } from './card.ts';
import { renderPacks } from './club.ts';
import { ctx } from './mode.ts';
import { renderScout, renderSquad } from './squad.ts';
import { renderFormation } from './board.ts';
import { renderMarket } from './transfers.ts';
import { renderVersus } from './versus.ts';
import { bindIntro } from './intro.ts';
import { GAME_NAME } from './name.ts';
import { cleanName } from './player.ts';
import { save } from './save.ts';
import { playSplash } from './splash.ts';

function renderLogin(root: HTMLElement, on: Actions) {
  const known = save.file.profiles.slice().sort((a, b) => Number(b.id === save.file.last) - Number(a.id === save.file.last));
  const enter = (name: string) => { on.drop(); save.login(name); on.go('intro'); };
  const input = h('input', { id: 'name', type: 'text', maxlength: '32', autocomplete: 'nickname', spellcheck: 'false', 'aria-describedby': 'name-error' });
  const error = h('p', { id: 'name-error', class: 'error', role: 'alert' });
  root.replaceChildren(...[
    h('h1', { class: 'logo' }, GAME_NAME),
    known.length ? h('ul', { class: 'saves', 'aria-label': 'Saved players' }, ...known.map((p) => {
      const c = p.slots.find((s) => s.id === p.active)?.career;
      const row = h('li', {},
        h('button', { type: 'button', class: 'save', onclick: () => enter(p.name) }, h('b', {}, p.name), h('span', {}, c ? `${TEAMS[c.me]!.name}, ${progress(c)}` : 'No team yet')),
        h('button', { type: 'button', class: 'quiet small', 'aria-label': `Delete player ${p.name}`, onclick: () => {
          row.replaceChildren(h('span', { class: 'warn' }, `Delete ${p.name} and all ${p.slots.length} saved teams?`),
            h('button', { type: 'button', class: 'danger small', onclick: () => { on.drop(); save.removeProfile(p.id); renderLogin(root, on); root.querySelector('button')?.focus(); } }, 'Delete'),
            h('button', { type: 'button', class: 'quiet small', onclick: () => renderLogin(root, on) }, 'Keep'));
          row.querySelector<HTMLElement>('button:last-child')!.focus();
        } }, 'Delete'));
      return row;
    })) : null,
    h('form', { novalidate: true, onsubmit: (e: Event) => {
      e.preventDefault();
      const name = cleanName(input.value);
      error.textContent = name ? '' : 'Enter a name to continue.';
      input.setAttribute('aria-invalid', String(!name));
      if (name) enter(name); else input.focus();
    } }, h('label', { for: 'name' }, known.length ? 'New player' : 'Player name'), input, error,
      h('button', { type: 'submit', class: known.length ? 'quiet' : null }, known.length ? 'Add player' : 'Log in')),
    h('p', { class: 'note' }, 'No password needed. Players and teams are saved on this device.'),
  ].filter((x) => x !== null));
}

/** Start-up flow: credits, login, how to play, pick a team the first time, then home. */
export function bindScreens(on: Omit<Actions, 'go'> & { leave: () => void }) {
  const pages: Record<string, (root: HTMLElement, a: Actions) => void> = {
    login: renderLogin, home: renderHome, team: renderTeams, club: renderClub, tables: renderTables, squad: renderSquad, scout: renderScout, players: renderPlayers, 'club-home': renderPacks, cup: renderCup, formation: renderFormation, market: renderMarket, versus: renderVersus,
  };
  const go = (screen: string) => {
    if (screen === 'home' && !save.career) screen = 'team';
    // Home is the season team; the pack club has its own hub.
    if (screen === 'home' || screen === 'login') ctx.mode = 'career';
    if (screen === 'club-home') ctx.mode = 'club';
    if (screen !== 'play') on.leave();
    document.body.dataset.screen = screen;
    if (screen === 'intro') openIntro();
    const page = pages[screen];
    if (!page) return;
    const root = byId(screen);
    page(root, { ...on, go });
    (root.querySelector<HTMLElement>('#home-play, #cup-play, #club-play, #versus-play') ?? root.querySelector<HTMLElement>('button:not(:disabled), input'))?.focus({ preventScroll: true });
  };
  const openIntro = bindIntro(byId('intro'), () => go('home'));
  playSplash(byId<HTMLCanvasElement>('splash'), byId<HTMLCanvasElement>('splash3d'), () => go('login'));
  return go;
}
