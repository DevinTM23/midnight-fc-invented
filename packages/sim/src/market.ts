import { clamp } from './play.ts';
import { nextFloat, range, type Rng } from './rng.ts';
import { bestLineup, POSITIONS, realSquad, SHAPES, SQUAD_MAX, type Card, type ShapeId } from './squad.ts';
import { TEAMS } from './teams.ts';

/** Anything that owns players and coins: a season team or a pack club. */
export interface Holder {
  coins: number; squad: Card[]; lineup: number[]; nextId: number; rng: Rng;
  /** Another club's bid for one of your players, if there is one. */
  offer?: Offer | null;
  /** Formation; the usual 4-3-3 when missing. */
  shape?: ShapeId;
  /** Players of yours who moved to other clubs, and where they play now. */
  sent?: { card: Card; team: number }[];
}
export const shapeOf = (h: Holder): ShapeId => h.shape ?? '4-3-3';
const need = (h: Holder) => SHAPES[shapeOf(h)].need;
/** `left` is how many more matches it stays open. */
export interface Offer { player: number; team: number; left: number; price: number }
/** The going rate for a bid, by skill: about 6 coins for a 3, 35 for a 7 and 94 for a 10. Always beats the Sell button. */
export const bidValue = (c: Card) => Math.max(4 + 0.09 * c.rating * c.rating * c.rating, sellPrice(c) * 1.25);
/** Offers saved before bids depended on skill were worth a flat 25. */
export const OLD_OFFER = 25;
/** Pack clubs collect cards, so they have room for more. */
export const roomFor = (h: Holder) => ('division' in h ? SQUAD_MAX * 2 : SQUAD_MAX);
export const samePlayer = (a: Card, b: Card) => !a.made && !b.made && a.name === b.name && a.nat === b.nat;
export const owns = (h: Holder, c: Card) => h.squad.some((x) => samePlayer(x, c));
/** Real players you own, so they do not also line up against you. */
export const ownedKeys = (h: Holder) => new Set(h.squad.filter((c) => !c.made).map((c) => `${c.name}/${c.nat}`));

/** Coins for selling a player. Rises steeply with skill; youth and room to grow add to it. */
export function sellPrice(c: Card): number {
  const base = 0.5 + 0.026 * c.rating * c.rating * c.rating * (1 + 0.06 * (c.pace - 5));
  const youth = 1 + clamp(26 - c.age, 0, 8) * 0.04 + (c.potential - c.rating) * 0.12 - clamp(c.age - 30, 0, 8) * 0.08;
  return Math.max(1, Math.floor(base * youth));
}
/** Whether the team could still field an eleven without this player. */
export function canSpare(h: Holder, id: number): boolean {
  const c = h.squad.find((x) => x.id === id);
  return !!c && h.squad.filter((x) => x.pos === c.pos).length > need(h)[c.pos];
}
/** Fills any gap in the eleven with the best player left. */
export function fixLineup(h: Holder) {
  const pos = (id: number) => h.squad.find((c) => c.id === id)?.pos, keep = h.lineup.filter((id) => pos(id));
  for (const p of POSITIONS) while (keep.filter((id) => pos(id) === p).length < need(h)[p]) {
    const next = h.squad.filter((c) => c.pos === p && !keep.includes(c.id)).sort((a, b) => b.rating - a.rating || a.id - b.id)[0];
    if (!next) { h.lineup = bestLineup(h.squad, shapeOf(h)); return; }
    keep.push(next.id);
  }
  h.lineup = keep;
}
export function sell(h: Holder, id: number): number {
  const c = h.squad.find((x) => x.id === id);
  if (!c || !canSpare(h, id)) return 0;
  const got = sellPrice(c);
  h.coins += got; leave(h, id);
  return got;
}
function leave(h: Holder, id: number) {
  h.squad = h.squad.filter((x) => x.id !== id);
  if (h.offer?.player === id) h.offer = null;
  fixLineup(h);
}

/** After each match an open offer gets closer to running out, or a new one may arrive. `me` is your own team, if it is a real one. */
export function offerTick(h: Holder, me = -1) {
  if (h.offer && (--h.offer.left <= 0 || !canSpare(h, h.offer.player))) h.offer = null;
  if (h.offer || nextFloat(h.rng) > 0.35) return;
  // Anyone can attract a bid, and better players more often.
  const wanted = h.squad.filter((c) => canSpare(h, c.id));
  let roll = nextFloat(h.rng) * wanted.reduce((n, c) => n + c.rating, 0);
  const c = wanted.find((x) => (roll -= x.rating) < 0) ?? wanted.at(-1);
  if (!c) return;
  const clubs = TEAMS.filter((t) => t.comp !== 'NAT' && t.id !== me).sort((a, b) => Math.abs((a.attack + a.defense) / 2 - c.rating) - Math.abs((b.attack + b.defense) / 2 - c.rating) || a.id - b.id).slice(0, 25);
  h.offer = { player: c.id, team: clubs[Math.floor(nextFloat(h.rng) * clubs.length)]!.id, left: 3, price: Math.ceil(bidValue(c) * range(h.rng, 1, 1.25)) };
}
export function takeOffer(h: Holder): boolean {
  const o = h.offer;
  if (!o || !canSpare(h, o.player)) return false;
  const c = h.squad.find((x) => x.id === o.player)!;
  h.coins += o.price; leave(h, o.player); moveTo(h, c, o.team);
  return true;
}

// ---- Formation ----
/** Changes formation and picks the best eleven for it. False when the squad does not have the players. */
export function setShape(h: Holder, shape: ShapeId): boolean {
  if (!SHAPES[shape] || !POSITIONS.every((p) => h.squad.filter((c) => c.pos === p).length >= SHAPES[shape].need[p])) return false;
  // Whoever can keep their place does.
  const kept = POSITIONS.flatMap((p) => { const now = h.lineup.filter((id) => h.squad.find((c) => c.id === id)?.pos === p); return now.sort((a, b) => h.squad.find((c) => c.id === b)!.rating - h.squad.find((c) => c.id === a)!.rating).slice(0, SHAPES[shape].need[p]); });
  h.shape = shape; h.lineup = kept; fixLineup(h);
  return true;
}
/** Swaps a starter for someone on the bench who plays the same position. */
export function swapIn(h: Holder, out: number, into: number): boolean {
  const a = h.squad.find((c) => c.id === out), b = h.squad.find((c) => c.id === into);
  if (!a || !b || a.pos !== b.pos || !h.lineup.includes(out) || h.lineup.includes(into)) return false;
  h.lineup = h.lineup.map((id) => (id === out ? into : id));
  return true;
}

// ---- Transfers ----
const SENT_MAX = 60;
function moveTo(h: Holder, c: Card, team: number) { h.sent = [...(h.sent ?? []).filter((s) => !samePlayer(s.card, c)), { card: c, team }].slice(-SENT_MAX); }
/** Players other clubs have because you let them go. */
export const joinedTo = (h: Holder, team: number): Card[] => (h.sent ?? []).filter((s) => s.team === team && !owns(h, s.card)).map((s) => s.card);
/** What a club wants for a player, in coins. More than anyone would bid for them. */
export const askPrice = (c: Card) => Math.ceil(bidValue(c) * 1.3);
/** What a club counts one of your players as being worth in a swap. */
export const swapValue = (c: Card) => Math.floor(bidValue(c) * 0.9);
export interface Listing { card: Card; team: number; price: number }
/** Everyone you could try to buy: every club player who is not already yours. */
export function listings(h: Holder, me: number): Listing[] {
  const mine = ownedKeys(h), away = new Set((h.sent ?? []).map((s) => `${s.card.name}/${s.card.nat}`));
  const out: Listing[] = [];
  for (const t of TEAMS) if (t.comp !== 'NAT' && t.id !== me) for (const card of realSquad(t.id)) { const key = `${card.name}/${card.nat}`; if (!mine.has(key) && !away.has(key)) out.push({ card, team: t.id, price: askPrice(card) }); }
  for (const s of h.sent ?? []) if (!owns(h, s.card)) out.push({ card: s.card, team: s.team, price: askPrice(s.card) });
  return out;
}
export const GIVE_MAX = 3;
export type DealProblem = 'gone' | 'coins' | 'players' | 'room' | 'short' | 'value';
/** Whether a club would agree to coins and players for one of theirs. `missing` is how many more coins they want. */
export function judgeDeal(h: Holder, want: Listing, coins: number, give: readonly number[]): { ok: boolean; missing: number; problem: DealProblem | null } {
  const cards = give.map((id) => h.squad.find((c) => c.id === id)), worth = cards.reduce((n, c) => n + (c ? swapValue(c) : 0), 0), missing = Math.max(0, want.price - worth - (Number.isFinite(coins) ? coins : 0));
  const no = (problem: DealProblem) => ({ ok: false, missing, problem });
  if (!Number.isInteger(coins) || coins < 0 || coins > h.coins) return no('coins');
  if (give.length > GIVE_MAX || new Set(give).size !== give.length || cards.some((c) => !c)) return no('players');
  if (owns(h, want.card)) return no('gone');
  if (h.squad.length - give.length + 1 > roomFor(h)) return no('room');
  const after = [...h.squad.filter((c) => !give.includes(c.id)), want.card];
  if (!POSITIONS.every((p) => after.filter((c) => c.pos === p).length >= need(h)[p])) return no('short');
  return missing > 0 ? no('value') : { ok: true, missing: 0, problem: null };
}
/** Signs a player for coins, players, or both. Returns the new card, or null if the club says no. */
export function makeDeal(h: Holder, me: number, want: { team: number; name: string; nat: string }, coins: number, give: readonly number[]): Card | null {
  // Look the player up again, so the price is always the real one.
  const l = listings(h, me).find((x) => x.team === want.team && x.card.name === want.name && x.card.nat === want.nat);
  if (!l || !judgeDeal(h, l, coins, give).ok) return null;
  const card: Card = { ...l.card, look: { ...l.card.look }, id: h.nextId++, no: null, goals: 0 };
  h.coins -= coins; h.squad.push(card); h.sent = (h.sent ?? []).filter((s) => !samePlayer(s.card, card));
  for (const id of give) { const c = h.squad.find((x) => x.id === id)!; leave(h, id); moveTo(h, c, l.team); }
  return card;
}
