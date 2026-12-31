import {
  createCup, cupMatch, isKnockout, parseCup, recordResult, roundName, shuffle, simScore, tabulate, winnerOf,
  type Cup, type Result, type Row,
} from './cup.ts';
import { offerTick, OLD_OFFER, shapeOf, type Holder } from './market.ts';
import { validCard, validHolder } from './club.ts';
import { createRng, nextFloat, type Rng } from './rng.ts';
import {
  bestLineup, eleven, complete, POSITIONS, SHAPES, realSquad, SCOUT_COST, scoutPlayers, signCost, SQUAD_MAX, teamAverage, trainCost, type Card, type Eleven,
} from './squad.ts';
import { CHAMPIONS_FIELD, COMPS, strength, TEAMS, teamsIn } from './teams.ts';

/** Your ongoing game: a season of ten matches, then the tournament you qualified for. */
export const SEASON_MATCHES = 10;
export interface Fixture extends Result { round: number }
export interface Career extends Holder {
  v: 2; me: number; season: number; rng: Rng;
  league: { name: string; teams: number[]; fixtures: Fixture[]; round: number };
  cup: Cup | null;
  stage: 'league' | 'cup' | 'done';
  record: { won: number; drawn: number; lost: number };
  trophies: { season: number; name: string }[];
  coins: number;
  squad: Card[];
  /** Ids of the eleven starters. */
  lineup: number[];
  /** Youngsters in the latest scouting report. */
  prospects: Card[];
  nextId: number;
}
export const START_COINS = 15;
/** For finishing top of your league. */
export const TITLE_COINS = 40;
const team = (me: number) => { const squad = realSquad(me); return { coins: START_COINS, squad, lineup: bestLineup(squad), prospects: [], nextId: 1000 }; };
export const myEleven = (c: Career): Eleven => eleven(c.squad, c.lineup, shapeOf(c));
export interface NextMatch { opponent: number; home: boolean; label: string; mustWin: boolean }

/** Everyone plays once a round; a and b swap so home and away stay balanced. */
function roundRobin(teams: number[], rounds: number): Fixture[] {
  const n = teams.length, spin = teams.slice(1), out: Fixture[] = [];
  for (let round = 0; round < rounds; round++) {
    const cycle = round % (n - 1), again = Math.floor(round / (n - 1)) % 2 === 1;
    const row = [teams[0]!, ...spin.slice(cycle), ...spin.slice(0, cycle)];
    for (let i = 0; i < n / 2; i++) {
      const pair = [row[i]!, row[n - 1 - i]!] as const;
      const swap = ((i === 0 ? cycle : i) % 2 === 1) !== again;
      out.push({ round, a: pair[swap ? 1 : 0], b: pair[swap ? 0 : 1], score: null });
    }
  }
  return out;
}

function newLeague(rng: Rng, me: number): Career['league'] {
  const comp = TEAMS[me]!.comp;
  let teams: number[], name: string;
  if (comp === 'NAT') {
    // A qualifying group of six: one from each strength band, home and away.
    const others = teamsIn('NAT').map((t) => t.id).filter((id) => id !== me).sort((a, b) => strength(b) - strength(a) || a - b);
    const band = Math.floor(others.length / 5);
    teams = [me, ...Array.from({ length: 5 }, (_, i) => others[i * band + Math.floor(nextFloat(rng) * band)]!)];
    name = 'Globe Cup qualifying';
  } else {
    teams = teamsIn(comp).map((t) => t.id);
    name = COMPS.find((c) => c.id === comp)!.name;
  }
  const order = shuffle(rng, teams);
  return { name, teams: order, fixtures: roundRobin(order, SEASON_MATCHES), round: 0 };
}

export function createCareer(seed: number, me: number): Career {
  if (!TEAMS[me] || !COMPS.find((c) => c.id === TEAMS[me]!.comp)!.pick) throw new Error('Pick a team');
  const rng = createRng(seed);
  return {
    v: 2, me, season: 1, rng, ...team(me), league: newLeague(rng, me), cup: null, stage: 'league',
    record: { won: 0, drawn: 0, lost: 0 }, trophies: [],
  };
}

export const leagueTable = (c: Career): Row[] => tabulate(c.league.teams, c.league.fixtures);
export const position = (c: Career) => leagueTable(c).findIndex((r) => r.team === c.me) + 1;

/** Which tournament a finishing place earns. */
export function reward(me: number, place: number): string | null {
  const comp = TEAMS[me]!.comp;
  if (comp === 'NAT') return place <= 4 ? 'Globe Cup' : null;
  if (comp === 'USA') return place <= 8 ? 'Star Cup' : null;
  return place <= 4 ? 'Crown Cup' : place <= 7 ? 'Shield Cup' : null;
}
export const qualifyLine = (me: number) => ({ NAT: 4, USA: 8 } as Record<string, number>)[TEAMS[me]!.comp] ?? 7;

const byStrength = (a: number, b: number) => strength(b) - strength(a) || a - b;
/** Takes the field and makes sure the player is in it, in place of the weakest team. */
const include = (me: number, field: number[]) =>
  field.includes(me) ? field : [me, ...field.slice().sort(byStrength).slice(0, field.length - 1)];

function startCup(c: Career, name: string) {
  const seed = Math.floor(nextFloat(c.rng) * 0x7fffffff);
  const rules = { name, halfSeconds: 75, extraTime: true, draw: 'seeded' as const };
  const table = leagueTable(c).map((r) => r.team);
  if (name === 'Globe Cup') {
    const out = new Set(table.slice(4));
    const field = [...table.slice(0, 4), ...teamsIn('NAT').map((t) => t.id).filter((id) => !table.includes(id)).sort(byStrength)]
      .filter((id) => !out.has(id)).slice(0, 48);
    c.cup = createCup(seed, { ...rules, size: 48, format: 'groups' }, c.me, field);
  } else if (name === 'Star Cup') {
    c.cup = createCup(seed, { ...rules, size: 8, format: 'knockout' }, c.me, table.slice(0, 8));
  } else {
    const clubs = TEAMS.filter((t) => t.comp !== 'NAT' && t.comp !== 'USA').map((t) => t.id);
    const field = name === 'Crown Cup' ? CHAMPIONS_FIELD.slice()
      : clubs.filter((id) => !CHAMPIONS_FIELD.includes(id)).sort(byStrength).slice(0, 36);
    c.cup = createCup(seed, { ...rules, size: 36, format: 'league' }, c.me, include(c.me, field));
  }
  c.stage = 'cup';
}

export function careerMatch(c: Career): NextMatch | null {
  if (c.stage === 'league') {
    const f = c.league.fixtures.find((m) => m.round === c.league.round && (m.a === c.me || m.b === c.me))!;
    return { opponent: f.a === c.me ? f.b : f.a, home: f.a === c.me, label: `${c.league.name}, match ${f.round + 1}`, mustWin: false };
  }
  const m = c.stage === 'cup' && c.cup ? cupMatch(c.cup) : null;
  return m && c.cup ? {
    opponent: m.a === c.me ? m.b : m.a, home: m.a === c.me,
    label: `${c.cup.rules.name}, ${roundName(c.cup, m.round).toLowerCase()}`, mustWin: isKnockout(c.cup, m.round),
  } : null;
}

/** Saves the player's result (goals for the player first) and moves the season on. */
export interface Reward { coins: number; why: string[] }
/** Coins for a result: more for strong opponents, for beating better teams, on harder settings and deep in cups. */
export function matchReward(c: Career, opponent: number, mine: [number, number], pens: [number, number] | null, level = 0): Reward {
  const edge = mine[0] - mine[1] || (pens ? pens[0] - pens[1] : 0), why: string[] = [];
  if (edge < 0) return { coins: 1, why: ['1 for playing'] };
  if (edge === 0) return { coins: 3, why: ['3 for a draw'] };
  let coins = 5;
  why.push('5 for the win');
  const add = (n: number, text: string) => { if (n > 0) { coins += n; why.push(`${n} ${text}`); } };
  const them = teamAverage(opponent), e = myEleven(c), us = (e.attack + e.defense + e.keeper) / 3;
  add(Math.round(Math.max(0, them - 4)), 'for a tough opponent');
  add(Math.min(8, Math.round(Math.max(0, them - us) * 2)), 'for beating a better team');
  add(Math.round(Math.max(0, level) * 2), 'for the difficulty');
  if (c.stage === 'cup' && c.cup && isKnockout(c.cup, c.cup.round)) add(roundName(c.cup, c.cup.round) === 'Final' ? 15 : 4, roundName(c.cup, c.cup.round) === 'Final' ? 'for winning the final' : 'for a knockout win');
  return { coins, why };
}

export function recordCareer(c: Career, mine: [number, number], pens: [number, number] | null, level = 0) {
  const match = careerMatch(c);
  if (match) c.coins += matchReward(c, match.opponent, mine, pens, level).coins;
  const edge = mine[0] - mine[1] || (pens ? pens[0] - pens[1] : 0);
  if (c.stage === 'league') {
    for (const f of c.league.fixtures) {
      if (f.round !== c.league.round) continue;
      f.score = f.a === c.me ? [mine[0], mine[1]] : f.b === c.me ? [mine[1], mine[0]] : simScore(c.rng, f.a, f.b);
    }
    c.league.round++;
    if (c.league.round === SEASON_MATCHES) {
      const place = position(c), cup = reward(c.me, place);
      if (place === 1 && TEAMS[c.me]!.comp !== 'NAT') { c.trophies.push({ season: c.season, name: c.league.name }); c.coins += TITLE_COINS; }
      if (cup) startCup(c, cup); else c.stage = 'done';
    }
  } else if (c.stage === 'cup' && c.cup) {
    recordResult(c.cup, mine, pens);
    if (c.cup.champion !== null) {
      if (c.cup.champion === c.me) c.trophies.push({ season: c.season, name: c.cup.rules.name });
      c.stage = 'done';
    }
  } else throw new Error('No match to record');
  // Countries cannot sell their players to anyone.
  if (TEAMS[c.me]!.comp !== 'NAT') offerTick(c, c.me);
  c.record[edge > 0 ? 'won' : edge < 0 ? 'lost' : 'drawn']++;
}

export function nextSeason(c: Career) {
  if (c.stage !== 'done') throw new Error('Season is not over');
  c.season++;
  passYear(c);
  c.league = newLeague(c.rng, c.me);
  c.cup = null;
  c.stage = 'league';
}

/** The player's matches this season, oldest first, for the schedule strip. */
export function myMatches(c: Career): { round: string; opponent: number; home: boolean; score: [number, number] | null; won: boolean | null }[] {
  const view = (m: Result, round: string, winner: number | null) => {
    const home = m.a === c.me;
    const score: [number, number] | null = m.score && (home ? m.score : [m.score[1], m.score[0]]);
    return { round, opponent: home ? m.b : m.a, home, score, won: !score || winner === null ? null : winner === c.me };
  };
  const mine = (m: Result) => m.a === c.me || m.b === c.me;
  const side = (m: Result) => (!m.score || m.score[0] === m.score[1] ? null : m.score[0] > m.score[1] ? m.a : m.b);
  return [
    ...c.league.fixtures.filter(mine).map((f) => view(f, `Match ${f.round + 1}`, side(f))),
    ...(c.cup?.matches.filter(mine).map((m) => view(m, roundName(c.cup!, m.round), winnerOf(m))) ?? []),
  ];
}

// ---- Building the squad ----
const at = (c: Holder, id: number) => c.squad.find((x) => x.id === id);
const count = (c: Holder, pos: Card['pos']) => c.squad.filter((x) => x.pos === pos).length;

/** Countries can only pick their own. Clubs look anywhere. */
const homeland = (c: Career) => (TEAMS[c.me]!.comp === 'NAT' ? TEAMS[c.me]!.short : undefined);
export function scout(c: Career): boolean {
  if (c.coins < SCOUT_COST) return false;
  c.coins -= SCOUT_COST;
  const e = myEleven(c);
  c.prospects = scoutPlayers(c.rng, c.nextId, (e.attack + e.defense + e.keeper) / 3, homeland(c));
  c.nextId += 3;
  return true;
}
export function sign(c: Career, id: number): boolean {
  const p = c.prospects.find((x) => x.id === id);
  if (!p || c.coins < signCost(p) || c.squad.length >= SQUAD_MAX) return false;
  c.coins -= signCost(p);
  c.prospects = c.prospects.filter((x) => x.id !== id);
  c.squad.push(p);
  return true;
}
export function train(c: Holder, id: number): boolean {
  const p = at(c, id);
  if (!p || p.rating >= p.potential || c.coins < trainCost(p)) return false;
  c.coins -= trainCost(p);
  p.rating++;
  return true;
}
/** Brings a player into the eleven for the weakest starter in the same position. */
export function start(c: Holder, id: number): boolean {
  const p = at(c, id);
  if (!p || c.lineup.includes(id)) return false;
  const out = c.lineup.map((x) => at(c, x)!).filter((x) => x.pos === p.pos).sort((a, b) => a.rating - b.rating || b.id - a.id)[0]!;
  c.lineup = c.lineup.map((x) => (x === out.id ? id : x));
  return true;
}
/** Between seasons the young improve, the old fade, and some retire. */
function passYear(c: Career) {
  for (const p of c.squad) {
    p.age++;
    if (p.age >= 31 && p.pace > 1 && nextFloat(c.rng) < 0.45) p.pace--;
    if (p.age <= 24 && p.rating < p.potential) p.rating++;
    else if (p.age >= 33 && p.rating > 1 && nextFloat(c.rng) < 0.5) p.rating--;
    p.potential = Math.max(p.rating, p.age >= 25 ? Math.min(p.potential, p.rating + 1) : p.potential);
  }
  c.squad = c.squad.filter((p) => p.age < 38 || nextFloat(c.rng) < 0.35);
  // An academy player steps up wherever retirements leave the squad short.
  for (const pos of POSITIONS) while (count(c, pos) < SHAPES[shapeOf(c)].need[pos]) {
    c.squad.push({ ...scoutPlayers(c.rng, c.nextId, 5, homeland(c))[0]!, pos });
    c.nextId += 3;
  }
  c.lineup = bestLineup(c.squad, shapeOf(c));
  c.prospects = [];
  c.offer = null;
}

/** Reads a saved career. Null when it is missing, damaged or from another version. */
export function parseCareer(text: string | null): Career | null {
  try {
    let c = JSON.parse(text ?? 'null') as Career;
    // Careers from before squads existed get their team's real one.
    if ((c.v as number) === 1 && TEAMS[c.me]) c = { ...c, ...team(c.me), v: 2 };
    if (c.offer) c.offer.price ??= OLD_OFFER;
    for (const p of [...c.squad, ...c.prospects]) complete(c.me, p);
    const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
    const club = (n: unknown) => whole(n) && n < TEAMS.length;
    const l = c.league;
    const ok = c.v === 2 && club(c.me) && whole(c.season) && c.season > 0 && Number.isInteger(c.rng.s)
      && ['league', 'cup', 'done'].includes(c.stage) && typeof l.name === 'string'
      && l.teams.length >= 6 && l.teams.every(club) && l.teams.includes(c.me) && whole(l.round) && l.round <= SEASON_MATCHES
      && l.fixtures.length === (l.teams.length / 2) * SEASON_MATCHES
      && l.fixtures.every((f) => whole(f.round) && club(f.a) && club(f.b) && (f.score === null || (f.score.length === 2 && f.score.every(whole))))
      && [c.record.won, c.record.drawn, c.record.lost].every(whole)
      && Array.isArray(c.trophies) && c.trophies.every((t) => whole(t.season) && typeof t.name === 'string')
      && validHolder(c) && c.prospects.every(validCard)
      && (c.stage === 'league' ? l.round < SEASON_MATCHES : l.round === SEASON_MATCHES)
      && (c.cup === null ? c.stage !== 'cup' : parseCup(JSON.stringify(c.cup)) !== null && (c.stage !== 'cup' || c.cup.champion === null));
    return ok ? c : null;
  } catch { return null; }
}
