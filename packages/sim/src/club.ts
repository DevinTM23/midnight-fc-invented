import { offerTick, OLD_OFFER, owns, roomFor, sellPrice, shapeOf, type Holder } from './market.ts';
import { createRng, nextFloat, type Rng } from './rng.ts';
import { bestLineup, eleven, BEARD_STYLES, FORMATION, HAIR_COLORS, HAIR_STYLES, POSITIONS, realSquad, scoutPlayers, SHAPES, type Card, type Eleven } from './squad.ts';
import { TEAMS } from './teams.ts';

/** The pack club: you only play the cards you pull. */
export interface PackClub extends Holder {
  v: 1; name: string;
  /** Which real club each card came from, by card id. */
  from: Record<number, number>;
  division: number; points: number; played: number; opened: number;
  record: { won: number; drawn: number; lost: number };
  /** Next opponent's team id. */
  opponent: number;
}
export type PackId = 'bronze' | 'silver' | 'gold';
/** Chances per card, shown to the player before they buy. Bands are skill out of 10. */
export const PACKS: Record<PackId, { name: string; price: number; odds: readonly { from: number; to: number; chance: number }[]; kid: number }> = {
  bronze: { name: 'Bronze', price: 12, kid: 0.004, odds: [{ from: 1, to: 4, chance: 0.8 }, { from: 5, to: 6, chance: 0.185 }, { from: 7, to: 8, chance: 0.0144 }, { from: 9, to: 9, chance: 0.0005 }, { from: 10, to: 10, chance: 0.0001 }] },
  silver: { name: 'Silver', price: 28, kid: 0.01, odds: [{ from: 1, to: 4, chance: 0.42 }, { from: 5, to: 6, chance: 0.48 }, { from: 7, to: 8, chance: 0.092 }, { from: 9, to: 9, chance: 0.007 }, { from: 10, to: 10, chance: 0.001 }] },
  gold: { name: 'Gold', price: 65, kid: 0.02, odds: [{ from: 1, to: 4, chance: 0 }, { from: 5, to: 6, chance: 0.61 }, { from: 7, to: 8, chance: 0.337 }, { from: 9, to: 9, chance: 0.046 }, { from: 10, to: 10, chance: 0.007 }] },
};
export const PACK_SIZE = 3;
export const DIVISIONS = 10, DIVISION_MATCHES = 5, PROMOTE = 9, STAY = 4;
export interface PullResult { card: Card; team: number; duplicate: boolean; coins: number; kid: boolean }

let bands: Map<number, { card: Card; team: number }[]> | null = null;
/** Every club player by skill, once each. */
function pool(): Map<number, { card: Card; team: number }[]> {
  if (bands) return bands;
  bands = new Map();
  for (const t of TEAMS) if (t.comp !== 'NAT') for (const card of realSquad(t.id)) { const l = bands.get(card.rating) ?? []; l.push({ card, team: t.id }); bands.set(card.rating, l); }
  return bands;
}
const pickFrom = <T,>(rng: Rng, list: readonly T[]) => list[Math.floor(nextFloat(rng) * list.length)]!;
/** Pack cards can grow beyond their usual limit now and then: the hidden gems. */
function mint(c: PackClub, card: Card): Card {
  const luck = nextFloat(c.rng), extra = luck > 0.985 ? 5 : luck > 0.9 ? 3 : luck > 0.55 ? 2 : 1;
  return { ...card, id: c.nextId++, goals: 0, potential: Math.min(10, Math.max(card.potential, card.rating + extra)) };
}

export function createClub(seed: number, name: string): PackClub {
  const c: PackClub = { v: 1, name, rng: createRng(seed), coins: 30, squad: [], lineup: [], nextId: 1, from: {}, division: DIVISIONS, points: 0, played: 0, opened: 0, record: { won: 0, drawn: 0, lost: 0 }, opponent: 0 };
  // A starter set: a full eleven and one spare in each outfield line, none of them any good yet.
  for (const pos of POSITIONS) for (let i = 0; i < FORMATION[pos] + (pos === 'GK' ? 0 : 1); i++) {
    for (;;) {
      const p = pickFrom(c.rng, pool().get(2 + Math.floor(nextFloat(c.rng) * 3))!);
      if (p.card.pos !== pos || owns(c, p.card)) continue;
      const card = mint(c, p.card); c.squad.push(card); c.from[card.id] = p.team; break;
    }
  }
  c.lineup = bestLineup(c.squad);
  draw(c);
  return c;
}
export const clubEleven = (c: PackClub): Eleven => eleven(c.squad, c.lineup, shapeOf(c));

/** Opens a pack. Someone you already own is sold on the spot. Null when you cannot afford it. */
export function openPack(c: PackClub, id: PackId): PullResult[] | null {
  const pack = PACKS[id];
  if (c.coins < pack.price) return null;
  c.coins -= pack.price; c.opened++;
  return Array.from({ length: PACK_SIZE }, (): PullResult => {
    if (nextFloat(c.rng) < pack.kid) {
      const card = { ...scoutPlayers(c.rng, c.nextId, 7)[0]!, id: c.nextId }; c.nextId += 3;
      card.rating = 5 + Math.floor(nextFloat(c.rng) * 2); card.potential = 9 + Math.floor(nextFloat(c.rng) * 2); card.pace = Math.max(card.pace, 7);
      return place(c, card, -1, true);
    }
    let roll = nextFloat(c.rng), band = pack.odds.at(-1)!;
    for (const o of pack.odds) { if (roll < o.chance) { band = o; break; } roll -= o.chance; }
    const list = Array.from({ length: band.to - band.from + 1 }, (_, i) => pool().get(band.from + i) ?? []).flat();
    const p = pickFrom(c.rng, list);
    return place(c, owns(c, p.card) ? p.card : mint(c, p.card), p.team, false);
  });
}
function place(c: PackClub, card: Card, team: number, kid: boolean): PullResult {
  const duplicate = !kid && owns(c, card), full = c.squad.length >= roomFor(c);
  if (duplicate || full) { const coins = sellPrice(card); c.coins += coins; return { card, team, duplicate, coins, kid }; }
  c.squad.push(card); if (team >= 0) c.from[card.id] = team;
  return { card, team, duplicate: false, coins: 0, kid };
}

/** Average skill of opponents in each division, from 10 (lowest) to 1. */
export const divisionLevel = (d: number) => 2.9 + (DIVISIONS - d) * 0.68;
function draw(c: PackClub) {
  const want = divisionLevel(c.division), near = TEAMS.filter((t) => t.comp !== 'NAT' && t.id !== c.opponent)
    .map((t) => ({ id: t.id, gap: Math.abs((t.attack + t.defense + t.keeper) / 3 - want) })).sort((a, b) => a.gap - b.gap || a.id - b.id).slice(0, 10);
  c.opponent = pickFrom(c.rng, near).id;
}
export function clubReward(c: PackClub, mine: [number, number], level = 0): { coins: number; why: string[] } {
  const edge = mine[0] - mine[1];
  if (edge < 0) return { coins: 3, why: ['3 for playing'] };
  if (edge === 0) return { coins: 6, why: ['6 for a draw'] };
  const why = ['10 for the win'], up = DIVISIONS - c.division, hard = Math.max(0, level) * 2;
  if (up) why.push(`${up} for division ${c.division}`);
  if (hard) why.push(`${hard} for the difficulty`);
  return { coins: 10 + up + hard, why };
}
export type SeasonEnd = 'up' | 'stay' | 'down' | 'champion' | null;
/** Saves a result and moves on. Tells you if five matches just decided your division. */
export function recordClub(c: PackClub, mine: [number, number], level = 0): SeasonEnd {
  c.coins += clubReward(c, mine, level).coins;
  const edge = mine[0] - mine[1];
  c.record[edge > 0 ? 'won' : edge < 0 ? 'lost' : 'drawn']++;
  c.points += edge > 0 ? 3 : edge === 0 ? 1 : 0; c.played++;
  let end: SeasonEnd = null;
  if (c.played === DIVISION_MATCHES) {
    if (c.points >= PROMOTE) { end = c.division === 1 ? 'champion' : 'up'; c.coins += 15 + (DIVISIONS - c.division) * 5; c.division = Math.max(1, c.division - 1); }
    else if (c.points < STAY && c.division < DIVISIONS) { end = 'down'; c.division++; } else end = 'stay';
    c.points = 0; c.played = 0;
  }
  offerTick(c); draw(c);
  return end;
}

const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
export const validCard = (p: Card): boolean => whole(p.id) && typeof p.name === 'string' && p.name.length > 0 && p.name.length <= 60 && POSITIONS.includes(p.pos) && whole(p.age)
  && whole(p.goals) && whole(p.pace) && p.pace >= 1 && p.pace <= 10 && whole(p.rating) && p.rating >= 1 && p.rating <= 10 && whole(p.potential) && p.potential >= p.rating && p.potential <= 10
  && typeof p.nat === 'string' && p.nat.length <= 4 && whole(p.look?.skin) && p.look.skin >= 1 && p.look.skin <= 6 && whole(p.look.hair) && p.look.hair < HAIR_COLORS
  && (p.look.style === undefined || (whole(p.look.style) && p.look.style < HAIR_STYLES)) && (p.look.beard === undefined || (whole(p.look.beard) && p.look.beard < BEARD_STYLES));
/** Checks shared by season teams and pack clubs: coins, squad and a legal eleven. */
export const validHolder = (h: Holder): boolean => whole(h.coins) && whole(h.nextId) && Number.isInteger(h.rng.s) && h.squad.length <= 80 && h.squad.every(validCard)
  && new Set(h.squad.map((p) => p.id)).size === h.squad.length && h.lineup.length === 11 && new Set(h.lineup).size === 11
  && (h.shape === undefined || Object.hasOwn(SHAPES, h.shape))
  && POSITIONS.every((pos) => h.lineup.filter((id) => h.squad.find((p) => p.id === id)?.pos === pos).length === SHAPES[shapeOf(h)].need[pos])
  && (h.sent === undefined || (Array.isArray(h.sent) && h.sent.length <= 60 && h.sent.every((s) => validCard(s.card) && whole(s.team) && s.team < TEAMS.length && TEAMS[s.team]!.comp !== 'NAT')))
  && (!h.offer || (h.squad.some((p) => p.id === h.offer!.player) && whole(h.offer.team) && h.offer.team < TEAMS.length && whole(h.offer.left) && whole(h.offer.price)));
export function parseClub(text: string | null): PackClub | null {
  try {
    const c = JSON.parse(text ?? 'null') as PackClub;
    if (c.offer) c.offer.price ??= OLD_OFFER;
    return c.v === 1 && typeof c.name === 'string' && c.name.length <= 40 && validHolder(c) && whole(c.division) && c.division >= 1 && c.division <= DIVISIONS && whole(c.points) && whole(c.played) && c.played < DIVISION_MATCHES
      && whole(c.opened) && whole(c.opponent) && c.opponent < TEAMS.length && [c.record.won, c.record.drawn, c.record.lost].every(whole) && Object.values(c.from).every((t) => whole(t) && t < TEAMS.length) ? c : null;
  } catch { return null; }
}
