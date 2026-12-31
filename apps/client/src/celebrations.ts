import type { Card } from '@pixel-pitch/sim';

export type Party = 'folded' | 'meditate' | 'wide' | 'shiver' | 'sky' | 'camera' | 'mask' | 'fists' | 'temple' | 'sign' | 'siu' | 'dance' | 'slide' | 'flip' | 'plane' | 'jump' | 'heart'
  | 'shush' | 'ears' | 'salute' | 'archer' | 'cradle' | 'phone' | 'selfie' | 'golf' | 'crest' | 'thump' | 'calma' | 'sleep' | 'point' | 'darts' | 'kneel'
  | 'robot' | 'griddy' | 'floss' | 'guitar' | 'swagger' | 'spin' | 'cartwheel' | 'roll' | 'dive' | 'swim' | 'pushups' | 'worm' | 'flagkick';
/** Celebrations these players are known for. */
const OWN: Record<string, Party> = {
  'Thibault Boisvert': 'folded', 'Halvor Sundby': 'meditate', 'Alfie Wainscott': 'wide', 'Ned Whitlock': 'shiver', 'Gareth Langthorne': 'shiver', 'Ramiro Corrales': 'sky', 'Eom Min-ho': 'camera', 'Anders Solheim': 'mask', 'Aleksei Antonov': 'fists', 'Kieran Fenwright': 'temple', 'Octavio Quintana': 'sign', 'Fábio Sampaio': 'dance', 'Armand Vasseur': 'phone', 'Martim Queirós': 'phone', 'Nahuel Olivares': 'mask', 'Owen Ravenhill': 'darts', 'Hassan Saadi': 'kneel', 'Baptiste Lachance': 'slide',
};
/** Big set pieces with props and effects; see showpieces.ts. */
export const SHOW_KINDS = ['rocket', 'throne', 'dj', 'surf', 'magic', 'fishing', 'dunk', 'lightning', 'bobsled', 'band', 'statue', 'matrix', 'ufo', 'freeze', 'maestro', 'wheelie'] as const;
export type Show = (typeof SHOW_KINDS)[number];
export const isShow = (kind: string): kind is Show => (SHOW_KINDS as readonly string[]).includes(kind);
/** Smaller moves, in the style of the big football games. Plain knee slides and jumps are left out on purpose. */
const MOVES: readonly Party[] = ['archer', 'robot', 'griddy', 'golf', 'guitar', 'worm', 'cartwheel', 'selfie', 'salute', 'swim', 'flip', 'darts', 'floss', 'point', 'roll', 'pushups', 'flagkick', 'cradle', 'sleep', 'swagger', 'phone', 'spin', 'shush', 'ears', 'calma', 'crest'];

export type Pick = { kind: Party | Show; team: false } | { kind: TeamParty; team: true };
/** Already seen, oldest first, so that nothing comes round again until everything has had a turn. */
export interface Deck { seen: string[]; count: number }
const KEY = 'pixel-pitch.celebrations.v1';
export function loadDeck(): Deck { try { const d = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Deck | null; if (d && Array.isArray(d.seen) && Number.isSafeInteger(d.count) && d.count >= 0) return { seen: d.seen.filter((x) => typeof x === 'string').slice(-80), count: d.count }; } catch { /* private window: start afresh */ } return { seen: [], count: 0 }; }
export function saveDeck(d: Deck) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* lasts for the visit */ } }
/** Deals the next celebration: mostly showpieces, with a trademark, a dance or a team one in between. */
export function deal(deck: Deck, p: Card, random: () => number = Math.random): Pick {
  const goal = deck.count++, n = goal % 5, own = goal % 15 === 1 ? OWN[p.name] : undefined;
  const next = <T extends string>(from: readonly T[]): T => { let left = from.filter((k) => !deck.seen.includes(k)); if (!left.length) { const last = deck.seen.at(-1); deck.seen = deck.seen.filter((k) => !(from as readonly string[]).includes(k)); left = from.filter((k) => k !== last); } const kind = left[Math.min(left.length - 1, Math.floor(random() * left.length))]!; deck.seen.push(kind); return kind; };
  if (n === 1) return { kind: own ?? next(MOVES), team: false };
  if (n === 3) return { kind: next(TEAM_PARTIES), team: true };
  return { kind: next(SHOW_KINDS), team: false };
}

/** Celebrations for the whole attack together. */
export type TeamParty = 'huddle' | 'row' | 'line' | 'slides' | 'bow' | 'lift' | 'conga' | 'pile' | 'photo' | 'bowling' | 'bounce' | 'cradles' | 'guard' | 'griddys';
export const TEAM_PARTIES: readonly TeamParty[] = ['bowling', 'row', 'pile', 'conga', 'photo', 'lift', 'guard', 'griddys', 'bow', 'cradles', 'line'];
