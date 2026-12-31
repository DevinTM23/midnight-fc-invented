import { clamp } from './play.ts';
import { nextFloat, range, type Rng } from './rng.ts';
import { moveOf, type MoveId } from './moves.ts';
import { NATIONS } from './nations.ts';
import { ROSTERS } from './rosters.ts';
import { TEAMS } from './teams.ts';
import type { Side } from './match.ts';

export type Position = 'GK' | 'DF' | 'MF' | 'FW';
/** Skin 1 (lightest) to 6 (darkest); hair is an index into the game's hair colors. */
export interface Look { skin: number; hair: number; style?: number; beard?: number }
export const NEUTRAL_SKIN = 3;
export const HAIR_COLORS = 6;
export const HAIR_STYLES = 13;
export const BEARD_STYLES = 6;
export interface Card {
  id: number; name: string; pos: Position; no: number | null; age: number;
  /** 1 to 10, shown as half stars. */
  rating: number;
  /** The most this player can reach. */
  potential: number;
  /** Found by your scouts rather than a real player. */
  made: boolean;
  /** How quick they are, 1 to 10. */
  pace: number;
  look: Look;
  /** Football code of the country they play for. */
  nat: string;
  goals: number;
}
export type ShapeId = '4-3-3' | '4-4-2' | '4-5-1' | '3-4-3' | '3-5-2' | '5-3-2';
export interface Shape {
  need: Record<Position, number>;
  /** Added to attackers' skill, and taken from defenders' (or the other way round). */
  tilt: number; about: string;
  /** Places on the board for each line, back to front: across 0 to 100, and up the pitch 0 to 100. Listed in lineup order. */
  spots: Record<Position, readonly (readonly [number, number])[]>;
  lanes: readonly (readonly [number, number])[];
}
const four = [[38, 24], [62, 24], [14, 30], [86, 30]] as const, three = [[50, 22], [26, 25], [74, 25]] as const, keeper = [[50, 9]] as const;
/** Formations. Each has a trade-off between scoring and defending, and changes where team-mates run. */
export const SHAPES: Record<ShapeId, Shape> = {
  '4-3-3': { need: { GK: 1, DF: 4, MF: 3, FW: 3 }, tilt: 0, about: 'Balanced, with wide forwards.', spots: { GK: keeper, DF: four, MF: [[50, 48], [27, 54], [73, 54]], FW: [[50, 84], [18, 78], [82, 78]] }, lanes: [[13, -5], [11, 9], [6, -18], [7, 19], [-7, 5]] },
  '4-4-2': { need: { GK: 1, DF: 4, MF: 4, FW: 2 }, tilt: 0, about: 'Two strikers close together, and wide midfielders.', spots: { GK: keeper, DF: four, MF: [[38, 50], [62, 50], [13, 57], [87, 57]], FW: [[38, 82], [62, 82]] }, lanes: [[14, -4], [13, 5], [3, -20], [3, 20], [-7, 3]] },
  '4-5-1': { need: { GK: 1, DF: 4, MF: 5, FW: 1 }, tilt: -0.4, about: 'Hard to break down, with one striker alone up front.', spots: { GK: keeper, DF: four, MF: [[50, 44], [30, 52], [70, 52], [11, 62], [89, 62]], FW: [[50, 84]] }, lanes: [[13, 1], [4, 9], [5, -19], [5, 20], [-6, -7]] },
  '3-4-3': { need: { GK: 1, DF: 3, MF: 4, FW: 3 }, tilt: 0.6, about: 'All-out attack. Expect gaps at the back.', spots: { GK: keeper, DF: three, MF: [[38, 48], [62, 48], [12, 56], [88, 56]], FW: [[50, 85], [22, 80], [78, 80]] }, lanes: [[15, -2], [13, 10], [10, -16], [8, 21], [-3, -8]] },
  '3-5-2': { need: { GK: 1, DF: 3, MF: 5, FW: 2 }, tilt: 0.25, about: 'Crowded midfield with short passes and two strikers.', spots: { GK: keeper, DF: three, MF: [[50, 42], [33, 52], [67, 52], [10, 60], [90, 60]], FW: [[38, 83], [62, 83]] }, lanes: [[13, -5], [12, 6], [3, -10], [4, 17], [-6, 8]] },
  '5-3-2': { need: { GK: 1, DF: 5, MF: 3, FW: 2 }, tilt: -0.6, about: 'Five at the back. Safe, but fewer goals.', spots: { GK: keeper, DF: [[50, 21], [30, 24], [70, 24], [10, 32], [90, 32]], MF: [[50, 48], [28, 54], [72, 54]], FW: [[38, 80], [62, 80]] }, lanes: [[14, -4], [12, 6], [1, -20], [2, 20], [-8, 2]] },
};
export const SHAPE_IDS = Object.keys(SHAPES) as ShapeId[];
/** The usual shape: one keeper, four defenders, three midfielders, three forwards. */
export const FORMATION: Record<Position, number> = SHAPES['4-3-3'].need;
export const POSITIONS: readonly Position[] = ['GK', 'DF', 'MF', 'FW'];
export const SQUAD_MAX = 26;
const YEAR = 2026;

const growth = (age: number) => (age <= 18 ? 4 : age <= 20 ? 3 : age <= 22 ? 2 : age <= 24 ? 1 : 0);

export function realSquad(team: number): Card[] {
  return ROSTERS[team]!.split(';').map((row, id) => {
    const [name, pos, no, born, rating, pace, skin, nat] = row.split('|') as [string, Position, string, string, string, string, string, string];
    const age = born ? YEAR - 1900 - Number(born) : 26, r = Number(rating);
    return { id, name, pos, no: no ? Number(no) : null, age, rating: r, potential: Math.min(10, r + growth(age)), made: false, pace: Number(pace), look: { skin: Number(skin) || NEUTRAL_SKIN, hair: 0 }, nat, goals: 0 };
  });
}

/** Fills in what older saves did not have yet: pace, and how the player looks. */
export function complete(team: number, c: Card) {
  const real = c.made ? undefined : realSquad(team).find((p) => p.name === c.name);
  // Real players always take their current look and nation; changes made in the game are kept separately.
  if (real) { c.look = real.look; c.nat = real.nat; }
  c.nat ??= [...NATIONS.keys()][c.id % NATIONS.size]!;
  c.pace ??= real?.pace ?? 5;
  c.look ??= real?.look ?? { skin: 1 + (c.id % 6), hair: 0 };
}

/** The strongest eleven, keeper first. */
export function bestLineup(squad: readonly Card[], shape: ShapeId = '4-3-3'): number[] {
  return POSITIONS.flatMap((pos) => squad.filter((c) => c.pos === pos).sort((a, b) => b.rating - a.rating || a.id - b.id).slice(0, SHAPES[shape].need[pos]).map((c) => c.id));
}
const mean = (list: number[]) => list.reduce((n, x) => n + x, 0) / Math.max(1, list.length);

/** A lineup as the match engine sees it, with a name for every player on the pitch. */
export interface Eleven extends Side { attackers: Card[]; defenders: Card[]; goalie: Card }
export function eleven(squad: readonly Card[], lineup: readonly number[], shape: ShapeId = '4-3-3'): Eleven {
  const on = lineup.map((id) => squad.find((c) => c.id === id)!), pick = (p: Position) => on.filter((c) => c.pos === p).sort((a, b) => b.rating - a.rating || a.id - b.id);
  const [goalie] = pick('GK'), df = pick('DF'), mf = pick('MF'), fw = pick('FW');
  const id = (c: Card): MoveId | null => moveOf(c)?.id ?? null;
  // Pitch order: the engine starts the ball with the first attacker and pairs defenders by index.
  // When a line runs short, the next one fills in: a full back joins the attack, or midfielders drop back.
  const front = { MF: [...mf], FW: [...fw], DF: [...df].reverse() }, turn = (a: 'MF' | 'FW') => (front[a].shift() ?? front[a === 'MF' ? 'FW' : 'MF'].shift() ?? front.DF.shift())!;
  const attackers = [turn('MF'), turn('FW'), turn('MF'), turn('FW'), turn('FW'), turn('MF')], back = [...mf].reverse(), defenders = [back.shift()!, ...df, ...back].slice(0, 6);
  const { tilt, lanes } = SHAPES[shape];
  return {
    lanes, attack: mean(attackers.map((c) => c.rating)) + tilt, defense: mean(df.map((c) => c.rating)) - tilt, keeper: goalie!.rating,
    skills: { attack: attackers.map((c) => c.rating + tilt), defense: defenders.map((c) => c.rating - tilt) },
    pace: { attack: attackers.map((c) => c.pace), defense: defenders.map((c) => c.pace) },
    moves: { attack: attackers.map(id), defense: defenders.map(id), keeper: id(goalie!) }, attackers, defenders, goalie: goalie!,
  };
}
/** A real team's best eleven, minus anyone who now plays for you. */
export function teamEleven(team: number, gone?: ReadonlySet<string>, joined: readonly Card[] = []): Eleven {
  const all = realSquad(team), left = [...(gone ? all.filter((c) => !gone.has(`${c.name}/${c.nat}`)) : all), ...joined.map((c, i) => ({ ...c, id: 500 + i }))];
  // Never leave them short of players.
  const s = POSITIONS.flatMap((pos) => { const have = left.filter((c) => c.pos === pos); return have.length >= FORMATION[pos] ? have : all.filter((c) => c.pos === pos); });
  return eleven(s, bestLineup(s));
}

/** What to call a player on the pitch. */
export function shortName(name: string): string {
  const parts = name.split(' ');
  if (parts.length === 1) return name;
  const last = parts.at(-1)!;
  // Family name first, as in Han Ji-woo
  if (/^[A-Z][a-z]+-[a-z]+$/.test(last) && parts.length === 2) return parts[0]!;
  if (/^(J[uú]nior|Jr\.?|Filho|Neto|II|III)$/.test(last)) return parts.at(-2)!;
  const at = parts.findIndex((p, i) => i > 0 && /^(van|von|de|der|den|di|da|dos|del|el|al|ter|ten|le|la|De|Van|El|Al|Le|La|Mac|St\.)$/.test(p));
  return at > 0 ? parts.slice(at).join(' ') : last;
}

const FIRST = 'Aaron|Abel|Adil|Akira|Alvaro|Amari|Andrei|Anton|Bram|Caio|Cillian|Dario|Davi|Deon|Diego|Elias|Emre|Enzo|Farid|Felix|Finn|Gael|Hugo|Idris|Ilya|Ivo|Jalen|Jonas|Kai|Kofi|Lars|Leandro|Liam|Luca|Malik|Marek|Mateo|Milan|Nabil|Nico|Noah|Oscar|Otto|Pablo|Rafa|Remy|Ruben|Samir|Sami|Soren|Tariq|Theo|Tomas|Viktor|Yusuf|Zane'.split('|');
const LAST = 'Abara|Adler|Almeida|Amoah|Arden|Baptiste|Barros|Bekker|Bellamy|Boateng|Brandt|Calder|Castel|Cisse|Conte|Costa|Dahl|Delgado|Diarra|Doyle|Duarte|Ekholm|Farkas|Ferro|Fonseca|Grant|Haddad|Hale|Hoshino|Ibarra|Jansen|Kane-Reid|Karlsen|Keita|Kovac|Kruger|Lindqvist|Lopes|Marchetti|Mbaye|Mendy|Moreau|Nakata|Novak|Nwosu|Okoro|Ortega|Osei|Petrov|Quinn|Ramires|Rossi|Santoro|Silveira|Sorensen|Tanaka|Toure|Vance|Varga|Vidal|Weiss|Yilmaz|Zeman'.split('|');

/** Three youngsters for a scouting report. Most are ordinary; now and then there is a gem. */
export function scoutPlayers(rng: Rng, firstId: number, level: number, home?: string): Card[] {
  const codes = [...NATIONS.keys()];
  const of = <T,>(list: readonly T[]) => list[Math.floor(nextFloat(rng) * list.length)]!;
  return [0, 1, 2].map((i) => {
    const pos = of(['GK', 'DF', 'DF', 'DF', 'MF', 'MF', 'MF', 'FW', 'FW', 'FW'] as const), age = 16 + Math.floor(nextFloat(rng) * 5);
    const rating = Math.round(clamp(level - 3 + range(rng, -1.5, 1.5), 1, 6)), luck = nextFloat(rng);
    const potential = Math.round(clamp(rating + 1 + luck * 3.5 + (luck > 0.88 ? 2.5 : 0), rating, 10));
    return { id: firstId + i, name: `${of(FIRST)} ${of(LAST)}`, pos, no: null, age, rating, potential, made: true, pace: Math.round(clamp(6 + (nextFloat(rng) + nextFloat(rng) - 1) * 5 - (pos === 'GK' ? 2 : 0), 1, 10)), look: { skin: 1 + Math.floor(nextFloat(rng) * 6), hair: Math.floor(nextFloat(rng) * 3) }, nat: home ?? of(codes), goals: 0 };
  });
}

/** Scouts are never certain: a range that contains the true potential. */
export function potentialRange(c: Card): [number, number] {
  if (c.potential <= c.rating) return [c.rating, c.rating];
  const skew = (c.id * 7 + c.name.length) % 3; // steady for each player
  return [Math.max(c.rating, c.potential - skew), Math.min(10, c.potential + 2 - skew)];
}
export const trainCost = (c: Card) => 4 + c.rating * 2;
export const signCost = (c: Card) => 4 + c.rating + potentialRange(c)[1];
export const SCOUT_COST = 6;
export const teamAverage = (team: number) => { const t = TEAMS[team]!; return (t.attack + t.defense + t.keeper) / 3; };
