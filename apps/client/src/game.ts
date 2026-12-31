import {
  setPieceOf, type SetPiece,
  botInputs, createBot, createMatch, createPenalty, createPlay, createRng, nextFloat, nextPlay, playFinished, shotAim, stepPlay, TICK,
  type Bot, type Eleven, type Match, type MatchRules, type Outcome, type PlayInput, type PlayReport, type PlayState, type Restart, type Rng, type Side,
} from '@pixel-pitch/sim';
import type { Gesture } from './input.ts';
import { PX, PY } from './render.ts';
import { Tape } from './tape.ts';

/** Settings that are part of the play itself. */
export interface PlayOptions { assist: number; aimSpeed: number; keeper: number; offside: boolean }
export type Mode = 'ready' | 'live' | 'result' | 'paused';
export type Drill = 'open' | 'penalty' | Restart;
export interface MatchInfo { label: string; teams: [number, number]; ended: (m: Match) => void; elevens: [Eleven, Eleven]; coins: (m: Match) => { coins: number; why: string[] } | null; /** Runs before each attack, for tired legs and substitutions. */ before?: (m: Match) => void; /** Two people share this device. */ two?: boolean }

const WATCH_PAUSE = 1.3;

/** Runs practice attacks and full matches. Holds no browser state. */
export class Game {
  mode: Mode = 'ready';
  play!: PlayState;
  last: Outcome | null = null;
  goals = 0;
  attempts = 0;
  drill: Drill = 'open';
  /** The player's own eleven, used in practice. */
  trainer: Eleven | null = null;
  match: Match | null = null;
  info: MatchInfo | null = null;
  report: PlayReport | null = null;
  /** Who is attacking in the current play: 0 is the player. */
  side: 0 | 1 = 0;
  speed = 1;
  /** The current attack, for the replay. */
  readonly tape = new Tape();
  private rng: Rng;
  private debt = 0;
  /** Actions from a frame too short to advance a tick. */
  private held: PlayInput[] = [];
  private resume: Mode = 'ready';
  private bot: Bot | null = null;
  private timer = 0;
  private restart: { x: number; y: number; restart: SetPiece } | null = null;
  /** Penalties after extra time, rather than one given during play. */
  shootout = false;

  constructor(seed: number, private options: PlayOptions) {
    this.rng = createRng(seed);
    this.newPlay();
  }
  private seed() { return Math.floor(nextFloat(this.rng) * 0x7fffffff); }
  get watching() { return this.match !== null && this.side === 1 && !this.info?.two; }
  /** Your ball is still in play for a corner or throw-in, or theirs is while you watch. */
  private get continues() { return this.mode === 'result' && !!this.report?.restart; }

  practice(drill: Drill = this.drill) {
    this.match = null; this.info = null; this.report = null; this.restart = null; this.last = null;
    if (drill !== this.drill) { this.goals = 0; this.attempts = 0; }
    this.drill = drill;
    this.newPlay();
  }
  /** Who scored the goal that ended the last attack, when it was not an odd rebound. */
  scorer: number | null = null;
  startMatch(sides: [Side, Side], rules: MatchRules, info: MatchInfo) {
    this.match = createMatch(this.seed(), sides, rules);
    this.info = info; this.report = null; this.last = null;
    this.newPlay();
  }

  newPlay() {
    this.tape.clear();
    if (this.match) {
      this.side = this.match.turn; this.shootout = this.match.period === 5;
      this.info?.before?.(this.match);
      const { assist, aimSpeed, offside } = this.options;
      this.play = nextPlay(this.match, this.side === 0 || this.info?.two ? { assist, aimSpeed, offside } : { assist: 3, aimSpeed: 1, offside });
      this.bot = this.side === 1 && !this.info?.two ? createBot(this.seed(), this.match.sides[1].attack) : null;
    } else {
      this.side = 0; this.bot = null; this.shootout = false;
      const at = this.restart ?? {
        x: this.drill === 'free' ? 74 + nextFloat(this.rng) * 9 : 38 + nextFloat(this.rng) * 24, y: this.drill === 'free' ? 22 + nextFloat(this.rng) * 24 : this.drill === 'open' ? 20 + nextFloat(this.rng) * 28 : nextFloat(this.rng) < 0.5 ? 0 : 68,
        restart: this.drill === 'open' ? undefined : this.drill,
      };
      const setup = { seed: this.seed(), spotX: at.x, spotY: at.y, restart: at.restart === 'penalty' ? undefined : at.restart, attack: this.trainer?.attack ?? 6, defense: 5, skills: this.trainer?.skills, pace: this.trainer?.pace, moves: this.trainer?.moves && { attack: this.trainer.moves.attack, defense: [], keeper: null }, ...this.options };
      this.play = at.restart === 'penalty' ? createPenalty(setup) : createPlay(setup);
    }
    this.mode = 'ready';
  }

  /** Assist changes apply now if the ball has not been played yet, otherwise from the next attack. */
  setOptions(options: PlayOptions, opponentKeeper?: number) {
    this.options = options;
    if (this.match && opponentKeeper !== undefined) this.match.sides[1].keeper = opponentKeeper;
    if (this.play.tick > 0) return;
    this.play.offsideOn = options.offside;
    if (this.side === 0 || this.info?.two) {
      Object.assign(this.play, { assist: options.assist, aimSpeed: options.aimSpeed, keeper: opponentKeeper ?? options.keeper });
      if (this.play.penalty) this.play.assist = 0;
    }
  }

  /** The main button: start, continue or resume. */
  advance() {
    if (this.mode === 'ready') this.mode = 'live';
    else if (this.mode === 'paused') this.mode = this.resume;
    else if (this.match?.over) { this.info!.ended(this.match); return; }
    else { this.newPlay(); if (this.watching) this.mode = 'live'; }
    this.debt = 0; this.held = [];
  }
  /** Sets the coming attack up again, after a change of players. */
  renew() { if (this.match && this.mode === 'ready' && this.play.tick === 0) this.newPlay(); }
  /** Finishes the opponent's attack without showing it. */
  skip() {
    if (this.mode === 'result' && this.match?.turn === 1 && !this.match.over) this.newPlay();
    while (this.watching && !this.match!.over) {
      while (!this.play.outcome) stepPlay(this.play, botInputs(this.bot!, this.play));
      this.finish(this.play.outcome);
      // Nobody watched this one, and only part of it was recorded.
      this.tape.clear();
      if (!this.report?.restart) return;
      this.newPlay();
    }
  }
  pause() {
    this.play.aim = null;
    if (this.mode !== 'live' && !(this.watching && this.continues)) return;
    this.resume = this.mode;
    this.mode = 'paused';
  }
  leaveMatch() { this.practice(); }

  frame(seconds: number, gestures: readonly Gesture[]) {
    const step = Math.min(seconds, 0.1);
    if (this.watching && this.continues && (this.timer -= step * this.speed) <= 0) { this.advance(); return; }
    if (this.mode !== 'live') return;
    this.debt += step * (this.watching ? this.speed : 1);
    let inputs = this.watching ? [] : [...this.held, ...gestures.map((g) => this.toInput(g))];
    while (this.debt >= TICK && !this.play.outcome) {
      stepPlay(this.play, this.bot ? botInputs(this.bot, this.play) : inputs.map((i) => ({ ...i, tick: this.play.tick })));
      this.tape.record(this.play);
      inputs = [];
      this.debt -= TICK;
    }
    this.held = inputs;
    if (this.play.outcome) this.finish(this.play.outcome);
  }

  /** Screen directions to pitch directions: the view is squashed, so undo that. */
  private toInput(g: Gesture): PlayInput {
    if (g.action === 'cancel' || g.action === 'bicycle' || g.action === 'special') return { tick: 0, action: g.action, x: 0, y: 0 };
    if (g.action === 'shoot') {
      const aim = shotAim(this.play);
      return aim ? { tick: 0, action: 'kick', ...aim } : { tick: 0, action: 'cancel', x: 0, y: 0 };
    }
    const power = Math.hypot(g.x, g.y), wx = g.x / PX, wy = g.y / PY, l = Math.hypot(wx, wy) || 1;
    return g.action === 'dodge'
      ? { tick: 0, action: 'dodge', x: g.x, y: g.y }
      : { tick: 0, action: g.action, x: (wx / l) * power, y: (wy / l) * power };
  }
  private finish(o: Outcome) {
    this.scorer = o.type === 'goal' && this.play.ball.kicker >= 0 ? this.play.ball.kicker : null;
    this.last = o;
    this.timer = WATCH_PAUSE;
    this.mode = 'result';
    if (this.match) { this.report = playFinished(this.match, this.play); return; }
    const next = setPieceOf(o); this.restart = next ? { x: o.x, y: o.y, restart: next } : null;
    if (this.restart) return;
    this.attempts++;
    if (o.type === 'goal') this.goals++;
  }
}
