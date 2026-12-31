import { clamp } from './play.ts';
import { eleven, type Card, type Eleven, type ShapeId } from './squad.ts';

/** Your team sheet during a match. Changes here last for this match only. */
export interface Bench { squad: readonly Card[]; shape: ShapeId; lineup: number[]; /** Minute each player came on. */ since: Record<number, number>; /** Taken off, and not allowed back. */ off: number[] }
export const MAX_SUBS = 5;
export const createBench = (squad: readonly Card[], lineup: readonly number[], shape: ShapeId): Bench => ({ squad, shape, lineup: [...lineup], since: Object.fromEntries(lineup.map((id) => [id, 0])), off: [] });
/** How fresh a player is, from 1 down. Older legs go sooner, and keepers hardly tire. */
export function energy(b: Bench, id: number, minute: number): number {
  const c = b.squad.find((x) => x.id === id), on = b.since[id];
  if (!c || on === undefined) return 1;
  return clamp(1 - (Math.max(0, minute - on) / 90) * (c.pos === 'GK' ? 0.15 : 0.6 + clamp(c.age - 28, 0, 8) * 0.025), 0.1, 1);
}
/** Why a change is not allowed, or null when it is. */
export function subProblem(b: Bench, out: number, into: number): 'used' | 'off' | 'position' | 'players' | null {
  const a = b.squad.find((c) => c.id === out), c = b.squad.find((x) => x.id === into);
  if (!a || !c || !b.lineup.includes(out) || b.lineup.includes(into)) return 'players';
  if (b.off.includes(into)) return 'off';
  if (b.off.length >= MAX_SUBS) return 'used';
  return a.pos === c.pos ? null : 'position';
}
export function substitute(b: Bench, out: number, into: number, minute: number): boolean {
  if (subProblem(b, out, into)) return false;
  b.lineup = b.lineup.map((id) => (id === out ? into : id)); b.off.push(out); b.since[into] = minute; delete b.since[out];
  return true;
}
/** How much skill and pace a completely drained player loses. */
const SKILL_DRAIN = 2, PACE_DRAIN = 2.6;
/** The same eleven with tired legs. `left` gives each player's energy, 0 to 1. */
export function tired(e: Eleven, left: (c: Card) => number): Eleven {
  const less = (list: readonly number[], cards: readonly Card[], most: number) => list.map((n, i) => Math.max(1, n - (1 - left(cards[i]!)) * most));
  const drop = (cards: readonly Card[]) => (cards.reduce((n, c) => n + 1 - left(c), 0) / cards.length) * SKILL_DRAIN;
  return { ...e, attack: Math.max(1, e.attack - drop(e.attackers)), defense: Math.max(1, e.defense - drop(e.defenders)),
    skills: { attack: less(e.skills!.attack, e.attackers, SKILL_DRAIN), defense: less(e.skills!.defense, e.defenders, SKILL_DRAIN) },
    pace: { attack: less(e.pace!.attack, e.attackers, PACE_DRAIN), defense: less(e.pace!.defense, e.defenders, PACE_DRAIN) } };
}
export const benchEleven = (b: Bench, minute: number): Eleven => tired(eleven(b.squad, b.lineup, b.shape), (c) => energy(b, c.id, minute));
/** The other team makes its own changes after an hour, so its legs stop getting heavier. */
export const rivalEnergy = (minute: number) => 1 - (Math.min(minute, 60) / 90) * 0.6;
