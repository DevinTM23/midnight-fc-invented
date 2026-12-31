import { clamp } from './play.ts';
import { createRng, nextFloat, type Rng } from './rng.ts';
import { strength, TEAMS } from './teams.ts';

/** Sizes for home-made tournaments. */
export const CUP_SIZES = [4, 8, 16, 32] as const;
export interface CupRules {
  name: string;
  /** 4, 8, 16 or 32; also 48 with groups (Globe Cup) and 36 with a league phase (Crown Cup). */
  size: number;
  format: 'knockout' | 'groups' | 'league';
  draw: 'random' | 'seeded';
  halfSeconds: number;
  extraTime: boolean;
}
export interface CupMatch {
  id: number; round: number;
  /** Group number, or -1 in the knockout rounds. */
  group: number;
  a: number; b: number;
  score: [number, number] | null;
  pens: [number, number] | null;
}
export interface Cup {
  v: 1; rules: CupRules; me: number; teams: number[]; groups: number[][];
  matches: CupMatch[]; round: number; rng: Rng; champion: number | null;
}
export interface Row { team: number; played: number; won: number; drawn: number; lost: number; for: number; against: number; points: number }

/** Matches everyone plays before the knockouts. */
const openingRounds = (r: CupRules) => ({ knockout: 0, groups: 3, league: 4 })[r.format];
/** Teams left when the straight bracket begins. */
const bracketSize = (r: CupRules) => (r.format === 'knockout' ? r.size : r.format === 'league' ? 16 : r.size === 48 ? 32 : r.size / 2);
const validSize = (r: CupRules) => (r.format === 'league' ? r.size === 36
  : (CUP_SIZES as readonly number[]).includes(r.size) || (r.format === 'groups' && r.size === 48));

export function shuffle(rng: Rng, list: number[]): number[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(nextFloat(rng) * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}
/** Bracket positions that keep the top seeds apart: 0 v 3, 1 v 2 for four teams. */
function bracket(n: number): number[] {
  let order = [0];
  while (order.length < n) { const size = order.length * 2; order = order.flatMap((x) => [x, size - 1 - x]); }
  return order;
}

export function createCup(seed: number, rules: CupRules, me: number, picks: readonly number[],
  pool: readonly number[] = TEAMS.map((t) => t.id)): Cup {
  if (!validSize(rules)) throw new Error('Unsupported tournament size');
  const rng = createRng(seed);
  const chosen = [...new Set([me, ...picks])].filter((id) => TEAMS[id]).slice(0, rules.size);
  const rest = shuffle(rng, pool.filter((id) => !chosen.includes(id)));
  const teams = [...chosen, ...rest].slice(0, rules.size);
  if (teams.length < rules.size) throw new Error('Not enough teams');
  const mixed = shuffle(rng, teams);
  const order = rules.draw === 'seeded' ? mixed.sort((a, b) => strength(b) - strength(a)) : mixed;
  const cup: Cup = { v: 1, rules, me, teams, groups: [], matches: [], round: 0, rng, champion: null };
  if (rules.format === 'groups') {
    const n = rules.size / 4;
    cup.groups = Array.from({ length: n }, (_, g) => [0, 1, 2, 3].map((pot) => order[pot * n + (pot % 2 ? n - 1 - g : g)]!));
    const days = [[[0, 1], [2, 3]], [[0, 2], [3, 1]], [[0, 3], [1, 2]]] as const;
    days.forEach((day, round) => cup.groups.forEach((g, group) =>
      day.forEach(([i, j]) => add(cup, round, group, g[i]!, g[j]!))));
  } else if (rules.format === 'league') {
    cup.groups = [order];
    leaguePhase(cup, order);
  } else addRound(cup, 0, bracket(rules.size).map((i) => order[i]!));
  settle(cup);
  return cup;
}
/** Four rounds of random opponents, never the same pair twice. */
function leaguePhase(cup: Cup, teams: number[]) {
  const met = new Set<number>();
  const key = (a: number, b: number) => Math.min(a, b) * 1000 + Math.max(a, b);
  for (let round = 0; round < openingRounds(cup.rules); round++) {
    for (;;) {
      const order = shuffle(cup.rng, teams), pairs: [number, number][] = [];
      while (order.length) {
        const a = order.pop()!, i = order.findIndex((b) => !met.has(key(a, b)));
        if (i < 0) break;
        pairs.push([a, order.splice(i, 1)[0]!]);
      }
      if (pairs.length * 2 < teams.length) continue;
      for (const [a, b] of pairs) { met.add(key(a, b)); add(cup, round, 0, a, b); }
      break;
    }
  }
}
const add = (cup: Cup, round: number, group: number, a: number, b: number) =>
  cup.matches.push({ id: cup.matches.length, round, group, a, b, score: null, pens: null });
function addRound(cup: Cup, round: number, teams: number[]) {
  for (let i = 0; i < teams.length; i += 2) add(cup, round, -1, teams[i]!, teams[i + 1]!);
}

export function winnerOf(m: CupMatch): number | null {
  if (!m.score) return null;
  const [a, b] = m.score[0] === m.score[1] && m.pens ? m.pens : m.score;
  return a === b ? null : a > b ? m.a : m.b;
}

export interface Result { a: number; b: number; score: [number, number] | null }
const goalDiff = (r: Row) => r.for - r.against;

/** Table order: points, goal difference, goals scored, head to head, then the order given. */
export function tabulate(ids: readonly number[], results: readonly Result[]): Row[] {
  const rows = new Map(ids.map((team) => [team, { team, played: 0, won: 0, drawn: 0, lost: 0, for: 0, against: 0, points: 0 } as Row]));
  const played = results.filter((m) => m.score);
  for (const m of played) for (const [team, f, g] of [[m.a, m.score![0], m.score![1]], [m.b, m.score![1], m.score![0]]] as const) {
    const r = rows.get(team);
    if (!r) continue;
    r.played++; r.for += f; r.against += g;
    if (f > g) { r.won++; r.points += 3; } else if (f === g) { r.drawn++; r.points++; } else r.lost++;
  }
  const headToHead = (x: number, y: number) => {
    let d = 0;
    for (const m of played) {
      if (m.a === x && m.b === y) d += m.score![0] - m.score![1];
      else if (m.a === y && m.b === x) d += m.score![1] - m.score![0];
    }
    return -d;
  };
  return [...rows.values()].sort((p, q) => q.points - p.points || goalDiff(q) - goalDiff(p) || q.for - p.for
    || headToHead(p.team, q.team) || ids.indexOf(p.team) - ids.indexOf(q.team));
}
export const standings = (cup: Cup, group: number): Row[] =>
  tabulate(cup.groups[group] ?? [], cup.matches.filter((m) => m.group === group));

export const cupMatch = (cup: Cup): CupMatch | null =>
  cup.matches.find((m) => m.round === cup.round && !m.score && (m.a === cup.me || m.b === cup.me)) ?? null;

export const isKnockout = (cup: Cup, round: number) => round >= openingRounds(cup.rules);
/** The Crown Cup has one extra round before its bracket. */
const playoffRound = (cup: Cup) => (cup.rules.format === 'league' ? openingRounds(cup.rules) : -1);

export function roundName(cup: Cup, round: number): string {
  if (!isKnockout(cup, round)) return cup.rules.format === 'league' ? `League match ${round + 1}` : `Group match ${round + 1}`;
  if (round === playoffRound(cup)) return 'Play-off';
  const first = openingRounds(cup.rules) + (cup.rules.format === 'league' ? 1 : 0);
  let teams = bracketSize(cup.rules);
  for (let i = first; i < round; i++) teams /= 2;
  return teams === 2 ? 'Final' : teams === 4 ? 'Semi-final' : teams === 8 ? 'Quarter-final' : `Round of ${teams}`;
}
export function roundCount(cup: Cup): number {
  let n = openingRounds(cup.rules) + (cup.rules.format === 'league' ? 1 : 0);
  for (let t = bracketSize(cup.rules); t > 1; t /= 2) n++;
  return n;
}

/** A quick result for a match nobody is watching. */
export function simScore(rng: Rng, home: number, away: number): [number, number] {
  const a = TEAMS[home]!, b = TEAMS[away]!;
  const goals = (attack: number, stop: number) => {
    let n = 0;
    for (let i = 0; i < 6; i++) if (nextFloat(rng) < clamp(0.24 + 0.035 * (attack - stop), 0.05, 0.6)) n++;
    return n;
  };
  return [goals(a.attack, (b.defense + b.keeper) / 2), goals(b.attack, (a.defense + a.keeper) / 2)];
}
function simulate(cup: Cup, m: CupMatch) {
  m.score = simScore(cup.rng, m.a, m.b);
  if (m.group < 0 && m.score[0] === m.score[1]) m.pens = nextFloat(cup.rng) < 0.5 ? [4, 3] : [3, 4];
}

/** Who goes through from the opening matches, in bracket order. */
function qualifiers(cup: Cup): number[] {
  const tables = cup.groups.map((_, g) => standings(cup, g));
  if (tables.length === 1) return tables[0]!.slice(0, 2).map((r) => r.team);
  if (cup.rules.size === 48) {
    // Top two in each group plus the eight best third-placed teams, ranked and seeded 1 to 32.
    const rank = (rows: Row[]) => rows.sort((p, q) => q.points - p.points || goalDiff(q) - goalDiff(p) || q.for - p.for || p.team - q.team);
    const seeds = [0, 1, 2].flatMap((place) => rank(tables.map((t) => t[place]!))).slice(0, 32).map((r) => r.team);
    const home = (team: number) => cup.groups.findIndex((g) => g.includes(team));
    // Teams from one group should not meet again straight away: swap the lower seed with a neighbour.
    for (let i = 0; i < 16; i++) {
      if (home(seeds[i]!) !== home(seeds[31 - i]!)) continue;
      for (const j of [i + 1, i - 1, i + 2, i - 2]) {
        if (j < 0 || j > 15 || home(seeds[j]!) === home(seeds[31 - i]!) || home(seeds[i]!) === home(seeds[31 - j]!)) continue;
        [seeds[31 - i], seeds[31 - j]] = [seeds[31 - j]!, seeds[31 - i]!];
        break;
      }
    }
    return bracket(32).map((i) => seeds[i]!);
  }
  // Group winners meet runners-up, and teams from one group land in opposite halves.
  const through: number[] = [];
  for (const side of [0, 1]) for (let g = 0; g < tables.length; g += 2)
    through.push(tables[g + side]![0]!.team, tables[g + 1 - side]![1]!.team);
  return through;
}

/** Plays out every other match and moves the cup on until the player is needed, or it is won. */
function settle(cup: Cup) {
  while (cup.champion === null && !cupMatch(cup)) {
    const now = cup.matches.filter((m) => m.round === cup.round);
    for (const m of now) if (!m.score) simulate(cup, m);
    if (cup.round < openingRounds(cup.rules) - 1) { cup.round++; continue; }
    let through: number[];
    if (cup.rules.format === 'league' && cup.round <= playoffRound(cup)) {
      const table = standings(cup, 0).map((r) => r.team);
      // 9th to 24th play off for the right to meet the top eight.
      if (cup.round < playoffRound(cup)) through = bracket(8).flatMap((i) => [table[8 + i]!, table[23 - i]!]);
      else through = bracket(8).flatMap((i, n) => [table[7 - i]!, winnerOf(now[n]!)!]);
    } else if (isKnockout(cup, cup.round)) through = now.map((m) => winnerOf(m)!);
    else through = qualifiers(cup);
    if (through.length === 1) { cup.champion = through[0]!; return; }
    cup.round++;
    addRound(cup, cup.round, through);
  }
}

/** Saves the player's result (goals for the player first) and moves the cup on. */
export function recordResult(cup: Cup, mine: [number, number], pens: [number, number] | null) {
  const m = cupMatch(cup);
  if (!m) throw new Error('No match to record');
  const turn = (s: [number, number]): [number, number] => (m.a === cup.me ? s : [s[1], s[0]]);
  if (m.group < 0 && mine[0] === mine[1] && (!pens || pens[0] === pens[1])) throw new Error('Knockout matches need a winner');
  m.score = turn(mine);
  m.pens = m.group < 0 && mine[0] === mine[1] && pens ? turn(pens) : null;
  settle(cup);
}

/** Reads a saved cup. Null when it is missing, damaged or from another version. */
export function parseCup(text: string | null): Cup | null {
  try {
    const c = JSON.parse(text ?? 'null') as Cup;
    const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
    const team = (n: unknown) => whole(n) && n < TEAMS.length;
    const pair = (p: unknown) => p === null || (Array.isArray(p) && p.length === 2 && p.every(whole));
    const r = c.rules;
    const ok = c.v === 1 && typeof r.name === 'string' && r.name.length <= 40 && ['knockout', 'groups', 'league'].includes(r.format) && validSize(r)
      && Number.isFinite(r.halfSeconds) && r.halfSeconds >= 20 && r.halfSeconds <= 600
      && typeof r.extraTime === 'boolean' && team(c.me) && c.teams.length === r.size && c.teams.every(team) && c.teams.includes(c.me)
      && c.groups.length === (r.format === 'groups' ? r.size / 4 : r.format === 'league' ? 1 : 0)
      && c.groups.every((g) => g.length === (r.format === 'league' ? 36 : 4) && g.every(team))
      && whole(c.round) && Number.isInteger(c.rng.s) && (c.champion === null || team(c.champion))
      && c.matches.length > 0 && c.matches.length <= 200
      && c.matches.every((m, i) => m.id === i && whole(m.round) && Number.isInteger(m.group) && team(m.a) && team(m.b) && pair(m.score) && pair(m.pens))
      && (c.champion !== null || cupMatch(c) !== null);
    return ok ? c : null;
  } catch { return null; }
}
