import type { MoveId } from './moves.ts';
import { awardAt, createPenalty, createPlay, type Outcome, type PlayState, type Restart } from './play.ts';
import { createRng, nextFloat, range, type Rng } from './rng.ts';

export interface Side {
  attack: number; defense: number; keeper: number;
  /** Runs that suit the formation. */
  lanes?: readonly (readonly [number, number])[];
  skills?: { attack: readonly number[]; defense: readonly number[] };
  pace?: { attack: readonly number[]; defense: readonly number[] };
  moves?: { attack: readonly (MoveId | null)[]; defense: readonly (MoveId | null)[]; keeper: MoveId | null };
}
export interface MatchRules {
  /** Playing time in one half, in seconds. */
  halfSeconds: number;
  /** Knockout ties need a winner. */
  mustWin: boolean;
  extraTime: boolean;
  /** Two people playing: neither side gets extra help. */
  equal?: boolean;
}
/** 1 and 2 are halves, 3 and 4 extra time, 5 penalties. */
export type Period = 1 | 2 | 3 | 4 | 5;
/** What the attacking side gets to take next while keeping the ball. */
export type SetPiece = Restart | 'penalty';
/** The set piece an outcome leads to, if any. */
export const setPieceOf = (o: Outcome): SetPiece | null => (o.type === 'corner' || o.type === 'throw' ? o.type : o.type === 'foul' || o.type === 'handball' ? awardAt(o.x, o.y) : null);
export interface Match {
  rng: Rng; sides: [Side, Side]; rules: MatchRules;
  score: [number, number]; period: Period; clock: number;
  /** Which side is attacking. Side 0 is the player. */
  turn: 0 | 1; opener: 0 | 1;
  /** Where the next attack starts. */
  start: { x: number; y: number; restart?: SetPiece };
  pens: { taken: [number, number]; scored: [number, number] };
  over: boolean;
}
export interface PlayReport {
  side: 0 | 1; goal: boolean;
  /** The same side keeps the ball for a corner, throw-in, free kick or penalty. */
  restart: SetPiece | null;
  /** The period that just finished, if one did. */
  ended: Period | null;
}

/** How often the player's own defense wins the ball after their keeper parries. */
export const PARRY_COVER = 0.75;
/** Clock used between attacks, on top of the play itself. */
const RESTART_SECONDS = 7;

const from = (m: Match, x: number) => ({ x, y: range(m.rng, 22, 46) });

export function createMatch(seed: number, sides: [Side, Side], rules: MatchRules): Match {
  const rng = createRng(seed);
  const opener = nextFloat(rng) < 0.5 ? 0 : 1;
  const m: Match = {
    rng, sides, rules, score: [0, 0], period: 1, clock: 0, turn: opener, opener,
    start: { x: 45, y: 34 }, pens: { taken: [0, 0], scored: [0, 0] }, over: false,
  };
  return m;
}

const periodLength = (m: Match) => (m.period > 2 ? m.rules.halfSeconds / 3 : m.rules.halfSeconds);

/** Sets up the next play for whichever side is attacking. */
export function nextPlay(m: Match, options: { assist: number; aimSpeed: number; offside: boolean }): PlayState {
  const us = m.sides[m.turn], them = m.sides[m.turn === 0 ? 1 : 0];
  const spot = m.start.restart === 'penalty';
  const setup = {
    seed: Math.floor(nextFloat(m.rng) * 0x7fffffff), spotX: m.start.x, spotY: m.start.y, restart: m.start.restart === 'penalty' ? undefined : m.start.restart,
    lanes: us.lanes, attack: us.attack, defense: them.defense, keeper: them.keeper, cover: m.turn === 1 && !m.rules.equal ? PARRY_COVER : undefined, ...options,
    skills: us.skills && them.skills ? { attack: us.skills.attack, defense: them.skills.defense } : undefined,
    pace: us.pace && them.pace ? { attack: us.pace.attack, defense: them.pace.defense } : undefined,
    moves: us.moves && them.moves ? { attack: us.moves.attack, defense: them.moves.defense, keeper: them.moves.keeper } : undefined,
  };
  return m.period === 5 || spot ? createPenalty(setup) : createPlay(setup);
}

/** True once the trailing side can no longer catch up. */
function shootoutDone({ taken: [ta, tb], scored: [a, b] }: Match['pens']): boolean {
  if (ta >= 5 && tb >= 5) return ta === tb && a !== b;
  return a > b + (5 - tb) || b > a + (5 - ta);
}

function endPeriod(m: Match) {
  const level = m.score[0] === m.score[1];
  m.clock = 0;
  if (m.period === 2 || m.period === 4) {
    if (!level || !m.rules.mustWin) { m.over = true; return; }
    m.period = m.period === 2 && m.rules.extraTime ? 3 : 5;
    m.turn = m.opener;
  } else {
    m.period = (m.period + 1) as Period;
    m.turn = m.opener === 0 ? 1 : 0;
  }
  m.start = from(m, 45);
}

/** Records a finished play: score, clock, possession and period changes. */
export function playFinished(m: Match, play: PlayState): PlayReport {
  const o = play.outcome!, side = m.turn, goal = o.type === 'goal';
  if (m.period === 5) {
    m.pens.taken[side]++;
    if (goal) m.pens.scored[side]++;
    m.turn = side === 0 ? 1 : 0;
    m.over = shootoutDone(m.pens);
    return { side, goal, restart: null, ended: m.over ? 5 : null };
  }
  m.clock += play.time + RESTART_SECONDS;
  const next = setPieceOf(o);
  if (next) {
    m.start = { x: o.x, y: o.y, restart: next };
    return { side, goal, restart: next, ended: null };
  }
  if (goal) m.score[side]++;
  const period = m.period;
  // The attack in progress always finishes, like stoppage time.
  if (m.clock >= periodLength(m)) {
    endPeriod(m);
    return { side, goal, restart: null, ended: period };
  }
  m.turn = side === 0 ? 1 : 0;
  // They restart from where they won it, or from their own half after a goal, save or miss.
  const x = goal ? 45 : o.type === 'saved' || o.type === 'out' ? 34 : Math.min(60, Math.max(26, 105 - o.x));
  m.start = from(m, x);
  return { side, goal, restart: null, ended: null };
}

/** Minutes played, 0 to 120, for tiredness. */
export const matchMinute = (m: Match): number => { const [from, span] = ([[0, 45], [45, 45], [90, 15], [105, 15], [120, 0]] as const)[m.period - 1]!; return from + Math.min(1, m.clock / periodLength(m)) * span; };

/** Minutes to show on the scoreboard, such as 23' or 45+2'. */
export function clockText(m: Match): string {
  if (m.period === 5) return 'Pens';
  const [from, span] = ([[0, 45], [45, 45], [90, 15], [105, 15]] as const)[m.period - 1]!;
  const minute = Math.floor((m.clock / periodLength(m)) * span);
  return minute < span ? `${from + minute}'` : `${from + span}+${minute - span + 1}'`;
}
export const periodName = (p: Period) => ['1st half', '2nd half', 'Extra time', 'Extra time', 'Penalties'][p - 1]!;

/** 0 or 1 for the winning side, or null for a draw. */
export function matchWinner(m: Match): 0 | 1 | null {
  const [a, b] = m.score[0] === m.score[1] ? m.pens.scored : m.score;
  return a === b ? null : a > b ? 0 : 1;
}
