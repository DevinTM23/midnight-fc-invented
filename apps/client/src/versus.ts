import { COMPS, strength, TEAMS, teamsIn } from '@pixel-pitch/sim';
import { h } from './dom.ts';
import { stars, swatch, type Actions } from './home.ts';
import { cleanName } from './player.ts';
import { save } from './save.ts';

/** A match between two people on one device. */
export const versus = { teams: [0, 13] as [number, number], names: ['Player 1', 'Player 2'] as [string, string] };
export function renderVersus(root: HTMLElement, on: Actions) {
  const mine = save.file.profiles.find((p) => p.id === save.file.last)?.name; if (versus.names[0] === 'Player 1' && mine) versus.names[0] = mine;
  if (versus.teams[0] === 0 && save.career && save.career.me !== versus.teams[1]) versus.teams[0] = save.career.me;
  const error = h('p', { class: 'error', role: 'alert' });
  const side = (i: 0 | 1) => { const show = h('div', { class: 'picked' }), draw = () => { const t = TEAMS[versus.teams[i]]!; show.replaceChildren(swatch(t.id), h('b', {}, t.name), stars(Math.round(strength(t.id) / 3))); };
    const pick = h('select', { id: `vs-team-${i}`, onchange: () => { versus.teams[i] = Number(pick.value); draw(); } }, ...COMPS.map((c) => h('optgroup', { label: c.name }, ...teamsIn(c.id).map((t) => h('option', { value: t.id, selected: t.id === versus.teams[i] }, t.name)))));
    const name = h('input', { id: `vs-name-${i}`, type: 'text', maxlength: '32', autocomplete: 'off', value: versus.names[i], oninput: () => { versus.names[i] = cleanName(name.value) || `Player ${i + 1}`; } });
    draw(); return h('div', { class: 'panel' }, h('h2', {}, i ? 'Second player' : 'First player'), h('label', { for: `vs-name-${i}` }, 'Name'), name, h('label', { for: `vs-team-${i}` }, 'Team'), pick, show); };
  root.replaceChildren(h('div', { class: 'head' }, h('h1', {}, '2 players')), h('p', {}, 'Play a friend on this device. One of you attacks while the other watches, then you swap. The message box says whose turn it is.'),
    h('div', { class: 'cols' }, side(0), side(1)), error, h('div', { class: 'actions' }, h('button', { type: 'button', class: 'quiet', onclick: () => on.go('home') }, 'Back'),
      h('button', { type: 'button', id: 'versus-play', onclick: () => { if (versus.teams[0] === versus.teams[1]) { error.textContent = 'Pick two different teams.'; return; } on.play('versus'); } }, on.resumable() === 'versus' ? 'Resume match' : 'Kick off')));
}
