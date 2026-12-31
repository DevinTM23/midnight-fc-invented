import { eleven, energy, MAX_SUBS, POSITIONS, setShape, SHAPE_IDS, SHAPES, shapeOf, shortName, subProblem, substitute, swapIn, type Bench, type Card, type Position, type ShapeId } from '@pixel-pitch/sim';
import { portrait } from './card.ts';
import { h } from './dom.ts';
import { stars, type Actions } from './home.ts';
import { ctx, holder, teamOf } from './mode.ts';
import { save } from './save.ts';

const LINE: Record<Position, string> = { GK: 'Goalkeeper', DF: 'Defender', MF: 'Midfielder', FW: 'Forward' };
interface Sheet {
  squad: readonly Card[]; lineup: readonly number[]; shape: ShapeId; team: (id: number) => number;
  /** 0 to 1, during a match. */
  fresh?: (id: number) => number; off?: readonly number[];
  chosen: number | null; choose: (id: number) => void;
}
const bar = (left: number) => h('i', { class: `fresh${left < 0.55 ? ' low' : left < 0.75 ? ' mid' : ''}`, role: 'img', 'aria-label': `${Math.round(left * 100)} percent fresh` }, h('b', { style: `width:${Math.round(left * 100)}%` }));

/** The eleven laid out on a pitch in their formation, with the bench beside it. */
function sheet(s: Sheet): HTMLElement {
  const by = (id: number) => s.squad.find((c) => c.id === id)!, picked = s.chosen === null ? null : by(s.chosen), playing = (id: number) => s.lineup.includes(id);
  const token = (c: Card, x: number, y: number) => h('button', { type: 'button', class: 'token', 'data-id': c.id, 'aria-pressed': String(c.id === s.chosen), style: `left:${x}%;bottom:${y}%`, 'aria-label': `${c.name}, ${LINE[c.pos]}, skill ${c.rating / 2} of 5${s.fresh ? `, ${Math.round(s.fresh(c.id) * 100)} percent fresh` : ''}`, onclick: () => s.choose(c.id) },
    portrait(c, s.team(c.id), 0.42), h('span', { class: 'who' }, shortName(c.name)), h('span', { class: 'num' }, c.rating), s.fresh ? bar(s.fresh(c.id)) : null);
  const field = h('div', { class: 'board', role: 'group', 'aria-label': `Formation ${s.shape}` }, h('div', { class: 'marks', 'aria-hidden': 'true' }),
    ...POSITIONS.flatMap((p) => s.lineup.map(by).filter((c) => c.pos === p).map((c, i) => token(c, ...(SHAPES[s.shape].spots[p][i] as [number, number])))));
  const can = (c: Card) => Number(!s.off?.includes(c.id) && (!picked || !playing(picked.id) || picked.pos === c.pos));
  const bench = s.squad.filter((c) => !playing(c.id)).sort((a, b) => can(b) - can(a) || POSITIONS.indexOf(a.pos) - POSITIONS.indexOf(b.pos) || b.rating - a.rating);
  const rows = bench.map((c) => { const gone = s.off?.includes(c.id), fits = !picked || !playing(picked.id) || picked.pos === c.pos;
    return h('button', { type: 'button', class: 'sub', 'data-id': c.id, disabled: !!gone || !fits, 'aria-pressed': String(c.id === s.chosen), onclick: () => s.choose(c.id) }, portrait(c, s.team(c.id), 0.3), h('span', { class: 'who' }, c.name), h('span', { class: 'pos' }, gone ? 'Taken off' : LINE[c.pos]), stars(c.rating)); });
  return h('div', { class: 'sheet' }, field, h('div', { class: 'bench', role: 'group', 'aria-label': 'Bench' }, h('h2', {}, 'Bench'), ...(rows.length ? rows : [h('p', {}, 'Nobody on the bench.')])));
}
/** Works out a pair from two taps, one on the pitch and one on the bench, in either order. */
function pair(squad: readonly Card[], lineup: readonly number[], a: number, b: number): [number, number] | null {
  const [out, into] = lineup.includes(a) ? [a, b] : [b, a];
  return lineup.includes(out) && !lineup.includes(into) && squad.find((c) => c.id === out)?.pos === squad.find((c) => c.id === into)?.pos ? [out, into] : null;
}
/** Redraws without losing the scroll position or the focused player. */
function redraw(root: HTMLElement, draw: () => void, focus: number | null) { const y = root.querySelector('.bench')?.scrollTop ?? 0; draw(); const b = root.querySelector('.bench'); if (b) b.scrollTop = root.querySelector('.token[aria-pressed=true]') ? 0 : y; if (focus !== null) root.querySelector<HTMLElement>(`[data-id="${focus}"]`)?.focus({ preventScroll: true }); }

/** The formation screen: look at the team, change its shape, and pick who starts. */
export function renderFormation(root: HTMLElement, on: Actions) {
  const c = holder(); if (!c) return;
  let chosen: number | null = null, note = 'Tap a player, then someone on the bench to swap them.';
  const draw = () => {
    const shape = shapeOf(c), e = eleven(c.squad, c.lineup, shape), half = (n: number) => String(Math.round(Math.max(1, Math.min(10, n))) / 2);
    root.replaceChildren(h('div', { class: 'head' }, h('h1', {}, 'Formation')),
      h('div', { class: 'tabs', role: 'group', 'aria-label': 'Formation' }, ...SHAPE_IDS.map((id) => { const short = !POSITIONS.every((p) => c.squad.filter((x) => x.pos === p).length >= SHAPES[id].need[p]); return h('button', { type: 'button', class: 'tab', 'aria-pressed': String(id === shape), disabled: short, title: short ? 'You do not have enough players for this one' : null, onclick: () => { if (setShape(c, id)) { on.drop(); save.store(); chosen = null; note = SHAPES[id].about; draw(); root.querySelector<HTMLElement>('.tab[aria-pressed=true]')?.focus(); } } }, id); })),
      h('p', { role: 'status' }, `${note} Attack ${half(e.attack)}, defense ${half(e.defense)}, keeper ${half(e.keeper)} out of 5.`),
      sheet({ squad: c.squad, lineup: c.lineup, shape, team: teamOf, chosen, choose: (id) => {
        const swap = chosen !== null && chosen !== id ? pair(c.squad, c.lineup, chosen, id) : null;
        if (swap && swapIn(c, ...swap)) { on.drop(); save.store(); const name = (x: number) => shortName(c.squad.find((p) => p.id === x)!.name); note = `${name(swap[1])} starts instead of ${name(swap[0])}.`; chosen = null; } else chosen = chosen === id ? null : id;
        redraw(root, draw, id);
      } }),
      h('div', { class: 'actions' }, h('button', { type: 'button', class: 'quiet', onclick: () => on.go('squad') }, 'Back to squad')));
  };
  note = `${SHAPES[shapeOf(c)].about} ${note}`; draw(); void ctx;
}

/** Substitutions during a match. `changed` runs after each one. */
export function openSubs(bench: Bench, minute: number, team: (id: number) => number, changed: () => void, closed: () => void, during = false) {
  const dialog = h('dialog', { class: 'subs', 'aria-label': 'Substitutions' }); let chosen: number | null = null, note = `Tap a tired player, then someone on the bench.${during ? ' Changes start with the next attack.' : ''}`;
  const name = (x: number) => shortName(bench.squad.find((p) => p.id === x)!.name);
  const draw = () => {
    const left = MAX_SUBS - bench.off.length;
    dialog.replaceChildren(h('div', { class: 'head' }, h('h1', {}, 'Substitutions'), h('span', { class: 'purse' }, h('b', {}, left), ` of ${MAX_SUBS} left`)), h('p', { role: 'status' }, note),
      sheet({ squad: bench.squad, lineup: bench.lineup, shape: bench.shape, team, fresh: (id) => energy(bench, id, minute), off: bench.off, chosen, choose: (id) => {
        const swap = chosen !== null && chosen !== id ? pair(bench.squad, bench.lineup, chosen, id) : null;
        if (swap) { const why = subProblem(bench, ...swap); if (!why && substitute(bench, swap[0], swap[1], minute)) { note = `${name(swap[1])} is on for ${name(swap[0])}${during ? ' from the next attack' : ''}.`; changed(); } else note = why === 'used' ? 'You have used all five substitutions.' : 'That change is not allowed.'; chosen = null; } else chosen = chosen === id ? null : id;
        redraw(dialog, draw, id);
      } }), h('div', { class: 'actions' }, h('button', { type: 'button', onclick: () => dialog.close() }, 'Back to match')));
  };
  draw(); dialog.addEventListener('close', () => { dialog.remove(); closed(); }); document.body.append(dialog); dialog.showModal();
}
