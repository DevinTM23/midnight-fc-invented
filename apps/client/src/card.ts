import { COMPS, moveOf, nation, POSITIONS, potentialRange, realSquad, teamsIn, type Card } from '@pixel-pitch/sim';
import { h } from './dom.ts';
import { stars, type Actions } from './home.ts';
import { matchKits } from './kits.ts';
import { asLook, BEARDS, bust, faceOf, STYLES } from './faces.ts';
import { clearLook, ownLook, save, setLook } from './save.ts';
import { sideOf } from './sides.ts';
import { HAIR, HAIR_NAMES, SKIN } from './sprites.ts';

const ROLE = { GK: 'Goalkeeper', DF: 'Defender', MF: 'Midfielder', FW: 'Forward' } as const;

export function flag(code: string, large = false) {
  const n = nation(code);
  return n.flag ? h('img', { class: large ? 'flag large' : 'flag', src: `/flags/${n.flag}.svg`, alt: n.name, title: n.name, loading: 'lazy', width: large ? 48 : 20, height: large ? 36 : 15 }) : h('span', { class: 'flag' }, n.name);
}
/** Head and shoulders in their team's kit. */
export function portrait(p: Card, team: number, scale: number) {
  const kits = matchKits(team, team === 0 ? 1 : 0), c = bust(p, p.pos === 'GK' ? kits.keeper : kits.players[0]);
  const frame = h('span', { class: 'portrait', 'aria-hidden': 'true' }, c);
  c.style.width = frame.style.width = `${c.width * scale}px`; c.style.height = frame.style.height = `${c.height * scale}px`;
  return frame;
}
const bar = (label: string, value: number) => h('div', { class: 'stat' }, h('dt', {}, label), h('dd', {}, h('i', { style: `width:${value * 10}%` }), h('span', {}, value)));

export function playerCard(p: Card, team: number): HTMLElement {
  const t = sideOf(team), move = moveOf(p), [lo, hi] = potentialRange(p), n = nation(p.nat);
  return h('div', { class: `tcard tier${p.rating >= 9 ? 4 : p.rating >= 7 ? 3 : p.rating >= 5 ? 2 : 1}`, style: `--shirt:${t.shirt};--shorts:${t.shorts}` },
    h('div', { class: 'art' }, h('span', { class: 'num' }, p.no ?? ''), portrait(p, team, 1), flag(p.nat, true)),
    h('h2', {}, p.name), h('p', {}, `${ROLE[p.pos]}, ${n.name}`), h('p', { class: 'club' }, p.made ? (p.potential >= 9 ? 'Wonderkid' : 'Youth player') : t.name === n.name ? 'National team' : t.name), stars(p.rating),
    h('dl', {}, bar('Skill', p.rating), bar('Pace', p.pace)),
    h('p', { class: move ? 'move' : 'move none' }, move ? h('b', {}, move.name) : 'No signature move'),
    h('p', { class: 'more' }, [`Age ${p.age}`, hi > p.rating && p.age <= 24 ? `could reach ${lo === hi ? hi / 2 : `${lo / 2} to ${hi / 2}`} stars` : '', p.goals ? `${p.goals} goals` : '', p.made ? 'found by your scouts' : ''].filter(Boolean).join(', ')));
}

/** Something you can do with a player from their card. Returning false keeps the card open. */
export interface CardAction { label: string; hint?: string; disabled?: boolean; quiet?: boolean; ask?: string; run: () => void }
/** One player's card, large, with what their signature move does and controls to correct how they look. */
export function openCard(p: Card, team: number, done: () => void, actions: () => CardAction[] = () => []) {
  const dialog = h('dialog', { class: 'looks', 'aria-label': `Player card: ${p.name}` });
  let editing = false;
  const choose = (label: string, names: readonly string[], now: number, pick: (i: number) => void) => {
    const id = `look-${label.replace(' ', '-')}`, s = h('select', { id, onchange: () => { pick(s.selectedIndex); draw(); dialog.querySelector<HTMLElement>(`#${id}`)?.focus(); } }, ...names.map((n, i) => h('option', { selected: i === now }, n)));
    return h('div', { class: 'choose' }, h('label', { for: id }, label), s);
  };
  const doing = () => {
    const list = actions();
    return list.length ? h('div', { class: 'doing' }, ...list.map((a) => {
      const b = h('button', { type: 'button', class: a.quiet ? 'quiet' : null, disabled: !!a.disabled, onclick: () => {
        // Anything that cannot be undone asks once more.
        if (a.ask && b.dataset.sure === undefined) { b.dataset.sure = ''; b.textContent = a.ask; b.className = 'danger'; return; }
        a.run();
        if (dialog.open) draw();
      } }, a.label);
      return b;
    })) : null;
  };
  const draw = () => {
    const look = asLook(faceOf(p)), move = moveOf(p);
    const group = (label: string, colors: readonly string[], names: readonly string[], now: number, pick: (i: number) => void) => h('div', { role: 'group', 'aria-label': label }, h('h3', {}, label),
      h('div', { class: 'swatches' }, ...colors.map((color, i) => h('button', { type: 'button', style: `background:${color}`, 'aria-label': names[i], title: names[i], 'aria-pressed': String(i === now), onclick: () => { pick(i); draw(); dialog.querySelector<HTMLElement>(`[aria-label="${label}"] [aria-pressed=true]`)?.focus(); } }))));
    dialog.replaceChildren(playerCard(p, team),
      ...(editing ? [group('Skin', SKIN, SKIN.map((_, i) => `Tone ${i + 1} of ${SKIN.length}`), look.skin - 1, (i) => setLook(p, { ...look, skin: i + 1 })), group('Hair', HAIR, HAIR_NAMES, look.hair, (i) => setLook(p, { ...look, hair: i })),
        choose('Hairstyle', STYLES, look.style!, (i) => setLook(p, { ...look, style: i })), choose('Facial hair', BEARDS, look.beard!, (i) => setLook(p, { ...look, beard: i })),
        ownLook(p) ? h('button', { type: 'button', class: 'quiet', onclick: () => { clearLook(p); editing = false; draw(); } }, 'Undo changes') : null].filter((x) => x !== null)
        : [move ? h('div', { class: 'learn' }, h('h3', {}, `Signature move: ${move.name}`), h('p', {}, move.what), h('p', {}, move.how)) : null, doing()].filter((x) => x !== null)),
      h('div', { class: 'actions' }, editing ? h('span') : h('button', { type: 'button', class: 'quiet', onclick: () => { editing = true; draw(); dialog.querySelector<HTMLElement>('.swatches [aria-pressed=true]')?.focus(); } }, 'Change look'), h('button', { type: 'button', onclick: () => dialog.close() }, 'Done')));
  };
  draw();
  dialog.addEventListener('close', () => { dialog.remove(); done(); });
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

/** Cards for every player of any team. */
export function renderPlayers(root: HTMLElement, on: Actions) {
  let team = save.career?.me ?? 0;
  const select = h('select', { id: 'cards-team', onchange: () => { team = Number(select.value); draw(); } }, ...COMPS.map((c) => h('optgroup', { label: c.name }, ...teamsIn(c.id).map((t) => h('option', { value: t.id, selected: t.id === team }, t.name)))));
  const list = h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Player cards' });
  const draw = () => {
    const squad = save.career?.me === team ? save.career.squad : realSquad(team);
    list.replaceChildren(...POSITIONS.map((pos) => h('section', {}, h('h2', {}, `${ROLE[pos]}s`), h('div', { class: 'cardwall' }, ...squad.filter((p) => p.pos === pos).sort((a, b) => b.rating - a.rating).map((p) =>
      h('button', { type: 'button', class: 'pick', 'aria-label': `${p.name}, ${ROLE[p.pos]}, ${nation(p.nat).name}`, onclick: () => openCard(p, team, draw) }, playerCard(p, team)))))));
  };
  draw();
  root.replaceChildren(h('div', { class: 'head' }, h('h1', {}, 'Player cards'), h('label', { for: 'cards-team', class: 'hide' }, 'Team'), select), list,
    h('div', { class: 'actions' }, h('button', { type: 'button', class: 'quiet', onclick: () => on.go('squad') }, 'Back to squad')));
}
