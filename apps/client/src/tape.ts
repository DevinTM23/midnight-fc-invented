import type { PlayState } from '@pixel-pitch/sim';

/** One moment of an attack: where everyone was, and what the ball was doing. */
export interface Moment { x: number[]; y: number[]; ball: [number, number, number]; owner: number; kicker: number; shot: boolean; bike: number }
/** Moments per second, the same as the game's own clock. */
export const RATE = 60;
const KEEP = 330;
/** Too short to be worth showing again. */
export const SHORTEST = 45;

/** Remembers the last few seconds of the current attack for the replay. */
export class Tape {
  moments: Moment[] = [];
  roles: ('attacker' | 'defender' | 'keeper')[] = [];
  /** The attack ended with a goal. */
  goal = false;
  get worth() { return this.moments.length >= SHORTEST; }
  clear() { this.moments = []; this.roles = []; this.goal = false; }
  record(s: PlayState) {
    // Waiting for a set piece to be taken, or aiming before the first touch, is not worth keeping.
    if (s.restart) { this.moments.length = 0; return; }
    if (!this.roles.length) this.roles = s.players.map((p) => p.role);
    const b = s.ball;
    this.moments.push({ x: s.players.map((p) => p.x), y: s.players.map((p) => p.y), ball: [b.x, b.y, b.z], owner: b.owner, kicker: b.kicker, shot: b.shot, bike: s.bicycle?.id ?? -1 });
    if (this.moments.length > KEEP) this.moments.shift();
    this.goal = s.outcome?.type === 'goal';
  }
}

export interface Cut { from: number; to: number; speed: number; view: 'side' | 'hero' | 'goal' }
/** Three looks at the same move: the build-up from the side, a slow close-up of the strike, then the finish from behind the goal. */
export function cuts(moments: readonly Moment[], goal: boolean): Cut[] {
  const n = moments.length; let kick = -1;
  for (let i = n - 1; i > 0 && kick < 0; i--) if (moments[i]!.shot && !moments[i - 1]!.shot) kick = i;
  if (kick < 0) for (let i = n - 1; i > 0 && kick < 0; i--) if (moments[i]!.owner < 0 && moments[i - 1]!.owner >= 0) kick = i;
  if (kick < 0) kick = Math.max(0, n - 40);
  const after = goal ? 50 : 24;
  return [{ from: Math.max(0, Math.min(kick - 130, n - 150)), to: n + after * 0.5, speed: 1, view: 'side' },
    { from: Math.max(0, kick - 22), to: Math.max(8, Math.min(n, kick + 12)), speed: 0.4, view: 'hero' }, { from: Math.max(0, kick - 4, n - 80), to: n + after, speed: 0.5, view: 'goal' }];
}
export const lengthOf = (list: readonly Cut[]) => list.reduce((s, c) => s + (c.to - c.from) / RATE / c.speed, 0);
