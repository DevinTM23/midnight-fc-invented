import { moveDefense, moveKeeper, moveSupport } from './ai.ts';
import type { MoveId } from './moves.ts';
import { createRng, nextFloat, range, type Rng } from './rng.ts';
import { GOAL, GRAVITY, PITCH, TICK, TUNE } from './tuning.ts';

/** How an attack ended. */
export interface Outcome { type: 'goal' | 'tackled' | 'intercepted' | 'saved' | 'out' | 'offside' | 'corner' | 'throw' | 'foul' | 'handball'; x: number; y: number }
/** Set pieces the attacking side can start from. */
export type Restart = 'corner' | 'throw' | 'free';
/** What a foul or handball at this spot earns the attackers: inside the box it is a penalty. */
export const awardAt = (x: number, y: number): 'free' | 'penalty' => (x >= PITCH.length - 16.5 && Math.abs(y - PITCH.width / 2) <= 20.15 ? 'penalty' : 'free');
export interface PlaySetup { seed: number; spotX: number; spotY: number; attack: number; defense: number;
  /** Pass magnet radius in metres, 0 (off) to 3.5. Part of the setup so every device replays it the same way. */
  assist?: number;
  /** Game speed while aiming, 0.05 to 1. */
  aimSpeed?: number;
  /** Goalkeeper ability, 1 to 10. Follows the defense rating when left out. */
  keeper?: number;
  restart?: Restart;
  /** Where the five supporting attackers run, relative to the ball. Set by the formation. */
  lanes?: readonly (readonly [number, number])[];
  /** Offside rule on. Defaults to on. */
  offside?: boolean;
  /** Chance, 0 to 1, that the defending side wins the ball after their keeper parries. Left to a scramble when missing. */
  cover?: number;
  /** Each player's own rating, in pitch order. Team ratings are used when left out. */
  skills?: { attack: readonly number[]; defense: readonly number[] };
  /** How quick each player is, 1 to 10 in the same order. 5 is average. */
  pace?: { attack: readonly number[]; defense: readonly number[] };
  /** Signature moves in the same order, and the keeper's. */
  moves?: { attack: readonly (MoveId | null)[]; defense: readonly (MoveId | null)[]; keeper: MoveId | null };
}
export interface PlayInput { tick: number; action: 'aim' | 'cancel' | 'kick' | 'dodge' | 'bicycle' | 'special'; x: number; y: number }
export type Role = 'attacker' | 'defender' | 'keeper';

export interface Player {
  id: number; team: 0 | 1; role: Role;
  x: number; y: number; vx: number; vy: number;
  /** Seconds left out of the play after a missed tackle. */
  stun: number;
  /** Attackers: where they run, relative to the ball. Defenders: the attacker they mark. */
  laneX: number; laneY: number; mark: number;
  /** This player's own rating, 1 to 10. */
  skill: number;
  /** How quick this player is, 1 to 10. */
  pace: number;
  /** Signature move, once per attack. Null once used. */
  special: MoveId | null;
  /** Already had a go at the current kick. */
  tried: boolean;
}
/** `z` is only a small arc for the eye; it never decides anything. */
export interface Ball {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  /** `target` is the teammate a pass is locked on to, or -1. */
  owner: number; target: number; kicker: number; shot: boolean; age: number;
  /** How far the current pass was meant to go. */
  length: number;
  /** Sideways pull on a curling shot, and whether defenders can reach the ball. */
  bend: number; safe: boolean;
  /** Reach a keeper loses against this shot. */
  sting: number;
}
export interface PlayState {
  tick: number; time: number; rng: Rng;
  attack: number; defense: number; assist: number; aimSpeed: number; keeper: number;
  players: Player[]; ball: Ball;
  /** A lone kick against the keeper: no rebounds, no run-up. */
  penalty: boolean;
  /** Waiting for a corner or throw-in to be taken. */
  restart: Restart | null;
  offsideOn: boolean;
  cover: number | null;
  /** After a parry: the side that will win the loose ball, and which defender is clearing it. */
  claim: { team: 0 | 1; id: number; since: number } | null;
  /** Teammates who were offside when the ball was last played. */
  offside: number[];
  /** Team that last touched the ball. */
  lastTouch: 0 | 1;
  aim: { x: number; y: number } | null;
  move: { kind: 'dodge' | 'sprint' | 'stall' | 'burst'; dir: number; left: number } | null;
  dodgeCooldown: number;
  /** Seconds left in which a side-step cannot be tackled. */
  slip: number;
  /** Seconds left before the player on the ball can be tackled. */
  settle: number;
  /** Latest rebound, for messages on screen. */
  event: { kind: 'post' | 'parry' | 'bicycle' | 'whiff' | MoveId; tick: number } | null;
  /** A teammate leaping for an overhead kick. `quality` is 1 for perfect timing. */
  bicycle: { id: number; quality: number } | null;
  outcome: Outcome | null;
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const dist = (ax: number, ay: number, bx: number, by: number) =>
  Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
const rating = (n: number) => clamp(Number.isFinite(n) ? n : 5, 1, 10);

const option = (n: number | undefined, fallback: number, lo: number, hi: number) =>
  n !== undefined && Number.isFinite(n) ? clamp(n, lo, hi) : fallback;

const LANES: readonly (readonly [number, number])[] = [[13, -5], [11, 9], [6, -18], [7, 19], [-7, 5]];
const LINE: readonly (readonly [number, number])[] = [[11, 1], [16, -8], [17, 9], [13, -19], [14, 19], [24, 0]];

export function createPlay(setup: PlaySetup): PlayState {
  const rng = createRng(setup.seed);
  const low = setup.spotY > PITCH.width / 2;
  const spotX = setup.restart === 'corner' ? 104 : clamp(setup.spotX, 3, 99);
  const spotY = setup.restart && setup.restart !== 'free' ? (low ? PITCH.width - 0.6 : 0.6) : clamp(setup.spotY, 3, PITCH.width - 3);
  const players: Player[] = [];
  const add = (team: 0 | 1, role: Role, x: number, y: number, laneX = 0, laneY = 0, mark = 0) =>
    players.push({
      id: players.length, team, role, x: clamp(x, 1, 104), y: clamp(y, 1, PITCH.width - 1),
      vx: 0, vy: 0, stun: 0, laneX, laneY, mark, tried: false,
      special: (team === 0 ? setup.moves?.attack[players.length] : role === 'defender' ? setup.moves?.defense[players.length - 6] : setup.moves?.keeper) ?? null,
      pace: rating((team === 0 ? setup.pace?.attack[players.length] : role === 'defender' ? setup.pace?.defense[players.length - 6] : undefined) ?? 5),
      skill: rating((team === 0 ? setup.skills?.attack[players.length] : role === 'defender' ? setup.skills?.defense[players.length - 6] : undefined) ?? (team === 0 ? setup.attack : setup.defense)),
    });
  add(0, 'attacker', spotX, spotY);
  for (const [lx, ly] of setup.lanes?.length === LANES.length ? setup.lanes : LANES) {
    const dx = lx + range(rng, -2, 3), dy = ly + range(rng, -3, 3);
    add(0, 'attacker', spotX + dx * 0.7, spotY + dy, dx, dy);
  }
  LINE.forEach(([lx, ly], i) =>
    add(1, 'defender', Math.min(spotX + lx + range(rng, -1.5, 1.5), 102), spotY + ly + range(rng, -2, 2), 0, 0, i));
  add(1, 'keeper', 103.6, PITCH.width / 2);
  if (setup.restart === 'free') lineUp(players, rng); else if (setup.restart) arrange(players, setup.restart, low ? 1 : -1, rng);
  return {
    tick: 0, time: 0, rng, attack: rating(setup.attack), defense: rating(setup.defense), players, penalty: false,
    restart: setup.restart ?? null, offsideOn: setup.offside ?? true, cover: setup.cover === undefined ? null : clamp(setup.cover, 0, 1), claim: null, offside: [], lastTouch: 0,
    assist: option(setup.assist, 0, 0, TUNE.assistMax), aimSpeed: option(setup.aimSpeed, TUNE.aimTimeScale, 0.05, 1),
    keeper: option(setup.keeper, rating(setup.defense), 1, 10),
    ball: { x: spotX, y: spotY, z: 0, vx: 0, vy: 0, vz: 0, owner: 0, target: -1, kicker: -1, shot: false, age: 0, length: 0, bend: 0, safe: false, sting: 0 },
    aim: null, move: null, dodgeCooldown: 0, slip: 0, settle: 0, event: null, bicycle: null, outcome: null,
  };
}

/** Players take up positions for a corner or throw-in. `side` is 1 when it is taken from the bottom of the screen. */
function arrange(players: Player[], restart: Restart, side: number, rng: Rng) {
  const taker = players[0]!;
  const box: readonly (readonly [number, number])[] = [[98, 4], [95, -1], [98, -6], [91, 5], [86, -3]];
  const touch: readonly (readonly [number, number])[] = [[8, 7], [-6, 9], [13, 14], [3, 17], [16, 24]];
  for (let i = 1; i <= 5; i++) {
    const p = players[i]!, [px, py] = (restart === 'corner' ? box : touch)[i - 1]!;
    p.x = clamp((restart === 'corner' ? px : taker.x + px) + range(rng, -1.5, 1.5), 1, 100);
    p.y = clamp((restart === 'corner' ? PITCH.width / 2 + side * (py + 4) : taker.y - side * py) + range(rng, -1.5, 1.5), 2, PITCH.width - 2);
  }
  for (const d of players) {
    if (d.role !== 'defender') continue;
    const m = players[d.mark]!;
    // The spare defender guards the middle instead of crowding the taker.
    d.x = clamp(d.mark === 0 ? (restart === 'corner' ? 100 : taker.x + 14) : m.x + range(rng, 1.4, 2.6), 1, 102.5);
    d.y = clamp(d.mark === 0 ? PITCH.width / 2 : m.y + range(rng, -1.5, 1.5), 1, PITCH.width - 1);
  }
}

/** A free kick: a wall in front of the ball when it is close to goal, and everyone else picking someone up. */
function lineUp(players: Player[], rng: Rng) {
  const taker = players[0]!, mid = PITCH.width / 2, gx = PITCH.length - taker.x, gy = mid - taker.y, far = Math.sqrt(gx * gx + gy * gy), ux = gx / far, uy = gy / far, side = taker.y > mid ? -1 : 1;
  const near = far < 42, box: readonly (readonly [number, number])[] = [[taker.x - 1.5, taker.y + side * 5], [94, mid + side * 9], [91, mid - side * 10], [96, mid + side * 3], [taker.x + 2, taker.y + (taker.y > mid ? -1 : 1) * 14]];
  const open: readonly (readonly [number, number])[] = [[taker.x + 8, taker.y + side * 7], [taker.x + 15, mid - 6], [taker.x + 13, mid + 9], [taker.x + 6, mid - side * 20], [taker.x - 7, taker.y + side * 4]];
  for (let i = 1; i <= 5; i++) { const p = players[i]!, [x, y] = (near ? box : open)[i - 1]!; p.x = clamp(x + range(rng, -1.2, 1.2), 1, 100); p.y = clamp(y + range(rng, -1.2, 1.2), 2, PITCH.width - 2); }
  const line = players.filter((p) => p.role === 'defender'), size = far < 30 ? 4 : near ? 3 : 0;
  // The spare defender and those marking deeper runners make the wall.
  const wall = size ? [line.find((d) => d.mark === 0)!, ...line.filter((d) => d.mark !== 0).sort((a, b) => players[a.mark]!.x - players[b.mark]!.x)].slice(0, size) : [];
  wall.forEach((d, i) => { const w = (i - (size - 1) / 2) * 0.95; d.x = clamp(taker.x + ux * TUNE.wallDistance - uy * w, 1, 102.5); d.y = clamp(taker.y + uy * TUNE.wallDistance + ux * w, 1, PITCH.width - 1); });
  for (const d of line) {
    if (wall.includes(d)) continue;
    const m = players[d.mark]!; d.x = clamp(d.mark === 0 ? taker.x + 14 : m.x + range(rng, 1.2, 2.2), 1, 102.5); d.y = clamp(d.mark === 0 ? mid : m.y + range(rng, -1.2, 1.2), 1, PITCH.width - 1);
    // Nobody may stand closer than the wall.
    const dx = d.x - taker.x, dy = d.y - taker.y, l = Math.sqrt(dx * dx + dy * dy) || 1; if (l < TUNE.wallDistance) { d.x = clamp(taker.x + (dx / l) * TUNE.wallDistance, 1, 102.5); d.y = clamp(taker.y + (dy / l) * TUNE.wallDistance, 1, PITCH.width - 1); }
  }
}

/** How far up an attacker may be: level with the second-last opponent, the ball, or halfway. */
export function offsideLine(s: PlayState): number {
  let last = 0, second = 0;
  for (const p of s.players) if (p.team === 1) {
    if (p.x > last) { second = last; last = p.x; } else if (p.x > second) second = p.x;
  }
  return Math.max(second, s.ball.x, PITCH.length / 2);
}
export const isOffside = (s: PlayState, p: Player): boolean =>
  s.offsideOn && !s.restart && !s.penalty && p.team === 0 && p.id !== s.ball.owner && p.x > offsideLine(s) + TUNE.offsideMargin;

/** A penalty: the kicker on the spot, the keeper on the line, nobody else. */
export function createPenalty(setup: PlaySetup): PlayState {
  const s = createPlay({ ...setup, spotX: 93.5, spotY: PITCH.width / 2, assist: 0 });
  s.players = s.players.filter((p) => p.id === 0 || p.role === 'keeper');
  s.players.forEach((p, id) => { p.id = id; });
  // The best finisher steps up.
  if (setup.skills) s.players[0]!.skill = rating(Math.max(...setup.skills.attack));
  s.penalty = true;
  return s;
}

/** Limits a player's vector to length 1. Null when it is not a usable number. */
function cleanVector(x: number, y: number): { x: number; y: number; power: number } | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  const cx = clamp(x, -1000, 1000), cy = clamp(y, -1000, 1000);
  const power = Math.sqrt(cx * cx + cy * cy);
  return power > 1 ? { x: cx / power, y: cy / power, power: 1 } : { x: cx, y: cy, power };
}

interface Launch { vx: number; vy: number; vz: number; shot: boolean; length: number }

/** Turns an aim into ball speed. Aims that line up with the goal in range become shots. */
function launch(fromX: number, fromY: number, dx: number, dy: number, power: number, range: number): Launch {
  const toGoal = PITCH.length - fromX;
  if (dx > 0.2 && toGoal < TUNE.shotDistance) {
    const crossY = fromY + (dy / dx) * toGoal;
    if (crossY > GOAL.top - 1.2 && crossY < GOAL.bottom + 1.2) {
      const speed = TUNE.shotSpeed + TUNE.shotSpeedRange * power;
      const t = toGoal / (speed * dx);
      return { vx: dx * speed, vy: dy * speed, vz: (GRAVITY * t) / 2, shot: true, length: toGoal };
    }
  }
  return launchPass(dx, dy, TUNE.passMin + range * power);
}

/** A free kick at goal starts wide and bends back in, so it can go round the wall. Returns the sideways pull. */
function swerve(s: PlayState, l: Launch, fromX: number, fromY: number): number {
  if (s.restart !== 'free' || !l.shot) return 0;
  const t = (PITCH.length - fromX) / l.vx, cross = fromY + l.vy * t, bend = (cross < PITCH.width / 2 ? 1 : -1) * TUNE.freeBend;
  l.vy -= (bend * t) / 2;
  return bend;
}

function launchPass(dx: number, dy: number, length: number): Launch {
  const speed = TUNE.passSpeed + TUNE.passSpeedRange * clamp((length - TUNE.passMin) / TUNE.passRange, 0, 1);
  return { vx: dx * speed, vy: dy * speed, vz: (GRAVITY * length) / speed / 2, shot: false, length };
}

/** Throw-ins do not carry as far as kicks. */
const reachOf = (s: PlayState) => (s.restart === 'throw' ? TUNE.throwRange : TUNE.passRange);

/** The teammate whose magnet circle the aim lands in, and where to send the ball to meet them. */
function findTarget(s: PlayState, dx: number, dy: number, power: number) {
  const b = s.ball, plain = launch(b.x, b.y, dx, dy, power, reachOf(s));
  const length = TUNE.passMin + reachOf(s) * power;
  if (s.assist <= 0 || (plain.shot && length > PITCH.length - b.x - 3)) return null;
  const landX = b.x + dx * length, landY = b.y + dy * length;
  let best: { id: number; x: number; y: number; d: number } | null = null;
  for (const p of s.players) {
    if (p.team !== 0 || p.id === b.owner) continue;
    const t = dist(b.x, b.y, p.x, p.y) / (TUNE.passSpeed + TUNE.passSpeedRange * power);
    const x = clamp(p.x + p.vx * t, 1, 103), y = clamp(p.y + p.vy * t, 1, PITCH.width - 1);
    // Aiming at the player or at the space they are running into both count.
    const d = Math.min(dist(landX, landY, p.x, p.y), dist(landX, landY, x, y));
    if (d <= s.assist && (!best || d < best.d)) best = { id: p.id, x, y, d };
  }
  return best;
}

/** Id of the teammate this aim would lock on to, or -1. */
export function passTarget(s: PlayState, x: number, y: number): number {
  const v = cleanVector(x, y);
  if (!v || v.power < TUNE.minKick || s.ball.owner < 0) return -1;
  return findTarget(s, v.x / v.power, v.y / v.power, v.power)?.id ?? -1;
}

export function previewKick(s: PlayState, x: number, y: number): { x: number; y: number }[] {
  const v = cleanVector(x, y);
  if (!v || v.power < TUNE.minKick || s.ball.owner < 0) return [];
  const { x: bx, y: by } = s.ball;
  const target = findTarget(s, v.x / v.power, v.y / v.power, v.power);
  const gap = target ? dist(bx, by, target.x, target.y) || 1 : 1;
  const l = target
    ? launchPass((target.x - bx) / gap, (target.y - by) / gap, gap)
    : launch(bx, by, v.x / v.power, v.y / v.power, v.power, reachOf(s));
  const bend = swerve(s, l, bx, by);
  const flight = l.shot ? (PITCH.length - bx) / l.vx : (2 * l.vz) / GRAVITY;
  const points: { x: number; y: number }[] = [];
  for (let i = 1; i <= 12; i++) points.push({ x: bx + (l.vx * flight * i) / 12, y: by + (l.vy * flight * i) / 12 + 0.5 * bend * ((flight * i) / 12) ** 2 });
  return points;
}

function kick(s: PlayState, v: { x: number; y: number; power: number }) {
  const b = s.ball;
  const spread = (0.085 - 0.006 * s.players[b.owner]!.skill) * (0.5 + v.power);
  const wobble = (nextFloat(s.rng) + nextFloat(s.rng) - 1) * spread;
  const target = findTarget(s, v.x / v.power, v.y / v.power, v.power);
  const gap = target ? dist(b.x, b.y, target.x, target.y) || 1 : 1;
  const ux = target ? (target.x - b.x) / gap : v.x / v.power, uy = target ? (target.y - b.y) / gap : v.y / v.power;
  const nx = ux - uy * wobble, ny = uy + ux * wobble, nl = Math.sqrt(nx * nx + ny * ny);
  const l = target ? launchPass(nx / nl, ny / nl, gap) : launch(b.x, b.y, nx / nl, ny / nl, v.power, reachOf(s));
  const bend = swerve(s, l, b.x, b.y);
  s.offside = s.players.filter((p) => isOffside(s, p)).map((p) => p.id);
  s.restart = null;
  s.lastTouch = 0;
  Object.assign(b, { vx: l.vx, vy: l.vy, vz: l.vz, shot: l.shot, length: l.length, bend, safe: false, sting: bend ? TUNE.freeSting : 0, kicker: b.owner, owner: -1, target: target ? target.id : -1, z: 0.1, age: 0 });
  for (const p of s.players) p.tried = false;
  s.move = null;
}

/**
 * Whether a bicycle kick is on: a pass in the air, long enough to hang, about to reach a teammate near goal.
 * `perfect` marks the last moment, when the strike is cleanest.
 */
export function bicycleChance(s: PlayState): { id: number; perfect: boolean } | null {
  const b = s.ball;
  if (s.outcome || s.bicycle || b.owner >= 0 || b.shot || s.lastTouch !== 0 || b.z <= 0 || b.length < TUNE.bikePass) return null;
  let who = s.players[b.target];
  if (!who) for (const p of s.players) {
    if (p.team === 0 && p.id !== b.kicker && (!who || dist(p.x, p.y, b.x, b.y) < dist(who.x, who.y, b.x, b.y))) who = p;
  }
  if (!who || who.stun > 0 || PITCH.length - who.x > TUNE.bikeDistance) return null;
  const dx = who.x - b.x, dy = who.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
  const closing = d > 0 ? (b.vx * dx + b.vy * dy) / d : 0;
  if (closing <= 2) return null;
  const wait = Math.max(0, d - TUNE.controlReach) / closing;
  return wait <= TUNE.bikeWindow ? { id: who.id, perfect: wait <= TUNE.bikePerfect } : null;
}

/** Boot meets ball: an acrobatic shot at the corner further from the keeper. */
function strikeOverhead(s: PlayState, p: Player, quality: number) {
  const b = s.ball, k = s.players.find((q) => q.role === 'keeper')!;
  s.bicycle = null;
  p.stun = TUNE.bikeDown;
  if (s.offside.includes(p.id)) return finish(s, 'offside', p.x, p.y);
  // Mistimed or marked tightly, it can miss the ball altogether.
  let crowd = 0;
  for (const d of s.players) if (d.role === 'defender' && d.stun <= 0 && dist(d.x, d.y, p.x, p.y) < 1.6) crowd++;
  if (nextFloat(s.rng) > 0.5 + 0.27 * quality + 0.018 * p.skill - 0.18 * crowd) { p.tried = true; s.event = { kind: 'whiff', tick: s.tick }; return; }
  const far = k.y > PITCH.width / 2 ? GOAL.top + 1.5 : GOAL.bottom - 1.5;
  const miss = (5.4 - 1.9 * quality) * (1.35 - 0.07 * p.skill);
  const y = far + (nextFloat(s.rng) + nextFloat(s.rng) - 1) * miss * 1.6;
  const dx = PITCH.length - b.x, dy = y - b.y, l = Math.sqrt(dx * dx + dy * dy) || 1;
  const pace = TUNE.bikeSpeed * (0.8 + 0.2 * quality), t = l / pace;
  Object.assign(b, { vx: (dx / l) * pace, vy: (dy / l) * pace, vz: (GRAVITY * t) / 2 - 1.2 / Math.max(t, 0.2), z: 1.6, shot: true, target: -1, kicker: p.id, age: 0 });
  for (const q of s.players) q.tried = false;
  s.lastTouch = 0;
  s.event = { kind: 'bicycle', tick: s.tick };
}

/** Whether the player on the ball can use their signature move right now. */
export function specialReady(s: PlayState): { id: number; move: MoveId } | null {
  const c = s.players[s.ball.owner];
  if (!c?.special || c.team !== 0 || s.outcome || s.restart || s.penalty) return null;
  const away = PITCH.length - s.ball.x;
  if (c.special === 'wall' || c.special === 'reader') return null;
  if (c.special === 'curler' && away > TUNE.curlerDistance) return null;
  if (c.special === 'rocket' && away > TUNE.rocketDistance) return null;
  if (c.special === 'laser' && !laserTarget(s, c)) return null;
  return { id: c.id, move: c.special };
}
const laserTarget = (s: PlayState, c: Player) => {
  let best: Player | null = null;
  for (const p of s.players) if (p.team === 0 && p.id !== c.id && p.x > c.x + 4 && dist(p.x, p.y, c.x, c.y) < 45 && !isOffside(s, p) && (!best || p.x > best.x)) best = p;
  return best;
};

function useSpecial(s: PlayState) {
  const ready = specialReady(s);
  if (!ready) return;
  const c = s.players[ready.id]!, b = s.ball, move = ready.move, k = s.players.find((p) => p.role === 'keeper')!;
  c.special = null; s.aim = null; s.event = { kind: move, tick: s.tick };
  if (move === 'burst') { s.move = { kind: 'burst', dir: 1, left: TUNE.burstTime }; s.slip = TUNE.burstTime * 0.7; return; }
  if (move === 'glide') { s.slip = TUNE.glideTime; return; }
  if (move === 'elastico') {
    for (const d of s.players) if (d.role === 'defender' && dist(d.x, d.y, c.x, c.y) < 3.6) d.stun = TUNE.missedTackleStun + 0.3;
    s.move = { kind: 'dodge', dir: c.y > PITCH.width / 2 ? -1 : 1, left: TUNE.dodgeTime }; s.slip = TUNE.dodgeTime + 0.3;
    return;
  }
  s.offside = s.players.filter((p) => isOffside(s, p)).map((p) => p.id);
  s.move = null; s.lastTouch = 0;
  for (const p of s.players) p.tried = false;
  const send = (x: number, y: number, pace: number, more: Partial<Ball>) => {
    const dx = x - b.x, dy = y - b.y, l = Math.sqrt(dx * dx + dy * dy) || 1, t = l / pace;
    Object.assign(b, { vx: (dx / l) * pace, vy: (dy / l) * pace, vz: (GRAVITY * t) / 2, z: 0.1, owner: -1, kicker: c.id, target: -1, age: 0, length: l, bend: 0, safe: false, sting: 0, shot: true }, more);
    return t;
  };
  if (move === 'laser') {
    const m = laserTarget(s, c)!, t = dist(b.x, b.y, m.x, m.y) / 27;
    send(clamp(m.x + m.vx * t, 1, 103), clamp(m.y + m.vy * t, 1, PITCH.width - 1), 27, { shot: false, target: m.id, safe: true });
    return;
  }
  // Both shots go for the side further from the keeper, less exactly for lesser finishers.
  const low = k.y > PITCH.width / 2 ? GOAL.top : GOAL.bottom, inward = low === GOAL.top ? 1 : -1;
  const y = low + inward * 1.3 + (nextFloat(s.rng) + nextFloat(s.rng) - 1) * (2.6 - 0.17 * c.skill);
  const t = send(PITCH.length, y, move === 'rocket' ? 37 : 25, { sting: move === 'rocket' ? TUNE.rocketSting : TUNE.curlerSting });
  // The curler starts out wide of the post and bends back in.
  if (move === 'curler') { b.bend = inward * TUNE.curl; b.vy -= (b.bend * t) / 2; }
}

function applyInput(s: PlayState, input: PlayInput) {
  if (input.action === 'special') { useSpecial(s); return; }
  if (input.action === 'bicycle') {
    const c = bicycleChance(s);
    if (c) s.bicycle = { id: c.id, quality: c.perfect ? 1 : 0.35 };
    return;
  }
  if (input.action === 'cancel') { s.aim = null; return; }
  const v = cleanVector(input.x, input.y);
  if (!v || s.ball.owner < 0) { if (input.action !== 'dodge') s.aim = null; return; }
  if (input.action === 'aim') s.aim = { x: v.x, y: v.y };
  else if (input.action === 'kick') {
    s.aim = null;
    if (v.power >= TUNE.minKick) kick(s, v);
  } else if (v.power > 0 && !s.restart && !s.penalty) {
    const side = Math.abs(v.y) >= Math.abs(v.x), fresh = s.dodgeCooldown <= 0;
    // Every side-step moves the player at once, however fast they come.
    if (side) s.move = { kind: 'dodge', dir: v.y > 0 ? 1 : -1, left: TUNE.dodgeTime };
    // Beating a tackle, sprinting and stalling still need a breather in between.
    if (!fresh) return;
    s.dodgeCooldown = TUNE.dodgeCooldown;
    if (side) s.slip = TUNE.dodgeTime;
    else if (v.x > 0) s.move = { kind: 'sprint', dir: 1, left: TUNE.sprintTime };
    else s.move = { kind: 'stall', dir: 0, left: TUNE.stallTime };
  }
}

const finish = (s: PlayState, type: Outcome['type'], x: number, y: number) => {
  s.aim = null;
  s.outcome = { type, x: clamp(x, 0, PITCH.length), y: clamp(y, 0, PITCH.width) };
};

function moveCarrier(s: PlayState, c: Player, dt: number) {
  if (s.penalty || s.restart) { c.vx = 0; c.vy = 0; s.ball.x = c.x + 0.5; s.ball.y = c.y; return; }
  const speed = TUNE.dribble + TUNE.dribblePerRating * c.skill + TUNE.paceDribble * (c.pace - 5);
  // Drift towards goal in the final third.
  const pull = c.x > 72 ? clamp((PITCH.width / 2 - c.y) * 0.05, -0.5, 0.5) : 0;
  c.vx = c.x >= 100 ? 0 : speed;
  c.vy = speed * pull;
  if (s.move) {
    if (s.move.kind === 'dodge') { c.vx = speed * 0.5; c.vy = TUNE.dodgeSpeed * s.move.dir; }
    else if (s.move.kind === 'burst') c.vx = c.x >= 100 ? 0 : TUNE.burstSpeed + TUNE.paceSprint * (c.pace - 5) * 0.5;
    else if (s.move.kind === 'sprint') c.vx = c.x >= 100 ? 0 : TUNE.sprintSpeed + TUNE.paceSprint * (c.pace - 5);
    else { c.vx = 0; c.vy = 0; }
    s.move.left -= dt;
    if (s.move.left <= 0) s.move = null;
  }
  c.x += c.vx * dt;
  c.y = clamp(c.y + c.vy * dt, 0.5, PITCH.width - 0.5);
  s.ball.x = Math.min(c.x + 0.5, 104.5); s.ball.y = c.y; s.ball.z = 0;
}

/** A defender puts the ball out of play: over the goal line beside the goal, or over the sideline. */
function knock(s: PlayState, where: 'behind' | 'touch') {
  const b = s.ball, side = b.y < PITCH.width / 2 ? -1 : 1;
  const dy = where === 'touch' ? (side < 0 ? -b.y : PITCH.width - b.y) : side * Math.max(3, Math.abs(PITCH.width / 2 + side * 9 - b.y));
  const dx = where === 'touch' ? range(s.rng, -2, 4) : Math.max(1, PITCH.length - b.x);
  const l = Math.sqrt(dx * dx + dy * dy) || 1, pace = 15 + l * 0.8;
  if (s.penalty) return finish(s, 'saved', b.x, b.y);
  Object.assign(b, { vx: (dx / l) * pace, vy: (dy / l) * pace, vz: 2, owner: -1, target: -1, kicker: -1, shot: false, age: 0, bend: 0, safe: false, sting: 0 });
  // Nobody reaches it before it is out.
  for (const p of s.players) p.tried = true;
  s.lastTouch = 1;
  s.move = null; s.aim = null;
}

function tryTackles(s: PlayState, c: Player, dt: number) {
  const late = s.time > TUNE.pressureFrom ? 3 : 1;
  for (const d of s.players) {
    if (s.restart || (s.settle > 0 && s.time < TUNE.pressureFrom)) break;
    if (d.role === 'attacker' || d.stun > 0 || dist(d.x, d.y, c.x, c.y) > TUNE.tackleReach) continue;
    if (s.slip > 0) {
      d.stun = TUNE.missedTackleStun;
      if (d.role === 'defender' && s.dodgeCooldown > 0 && nextFloat(s.rng) < TUNE.tripChance) return finish(s, 'foul', c.x, c.y);
      continue;
    }
    const edge = s.move?.kind === 'sprint' ? 0.6 : 1;
    const rate = Math.max(0.5, TUNE.tackleRate + TUNE.tacklePerRating * (d.skill - c.skill * 0.8)) * late * edge;
    if (nextFloat(s.rng) >= rate * dt) continue;
    if (d.role === 'keeper') return finish(s, 'saved', c.x, c.y);
    if (nextFloat(s.rng) < TUNE.foulChance) return finish(s, 'foul', c.x, c.y);
    // Near the sideline a tackle often knocks the ball into touch.
    const wide = c.y < TUNE.touchZone || c.y > PITCH.width - TUNE.touchZone;
    if (wide && nextFloat(s.rng) < TUNE.touchChance) return knock(s, 'touch');
    return finish(s, 'tackled', c.x, c.y);
  }
  if (s.time > TUNE.hardStop) finish(s, s.penalty ? 'out' : 'tackled', c.x, c.y);
}

/** The magnet: inside the circle, the ball bends towards the teammate it was meant for. */
function pullToTarget(s: PlayState, dt: number) {
  const b = s.ball, p = s.players[b.target];
  if (!p) return;
  const d = dist(b.x, b.y, p.x, p.y);
  if (d > s.assist || d < 0.01) return;
  const speed = Math.max(TUNE.assistMinSpeed, Math.sqrt(b.vx * b.vx + b.vy * b.vy));
  const ease = Math.min(1, TUNE.assistTurn * dt);
  b.vx += (((p.x - b.x) / d) * speed - b.vx) * ease;
  b.vy += (((p.y - b.y) / d) * speed - b.vy) * ease;
}

/** Puts a deflected ball back in play for anyone, the shooter included. */
function rebound(s: PlayState, kind: 'post' | 'parry', vx: number, vy: number, vz: number) {
  if (s.penalty) { s.event = { kind, tick: s.tick }; return finish(s, kind === 'parry' ? 'saved' : 'out', s.ball.x, s.ball.y); }
  Object.assign(s.ball, { vx, vy, vz, shot: false, target: -1, kicker: -1, age: 0, bend: 0, safe: false, sting: 0 });
  for (const p of s.players) p.tried = false;
  s.event = { kind, tick: s.tick };
}

/** Keeper's single attempt as the ball reaches them. True when they got to it. */
function keeperSaves(s: PlayState, k: Player, atY: number): boolean {
  const b = s.ball, gap = Math.abs(atY - k.y), reach = TUNE.keeperReach + TUNE.keeperReachPer * s.keeper + (k.special === 'wall' ? TUNE.wallReach : 0) - b.sting;
  k.tried = true;
  if (gap >= reach) return false;
  const save = Math.min(0.99, TUNE.keeperSave + TUNE.keeperSavePer * s.keeper) - 0.25 * (gap / reach);
  if (nextFloat(s.rng) >= save) return false;
  const pace = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  const hold = TUNE.keeperCatch + TUNE.keeperCatchPer * s.keeper - 0.02 * Math.max(0, pace - 19) - 0.25 * (gap / reach);
  if (!b.shot || nextFloat(s.rng) < hold) {
    k.y = atY;
    Object.assign(b, { x: k.x - 0.4, y: k.y, z: 0.6, vx: 0, vy: 0, vz: 0 });
    finish(s, 'saved', k.x, k.y);
    return true;
  }
  b.x = k.x - 0.2; b.y = atY; k.y = atY;
  s.lastTouch = 1;
  if (!s.penalty && s.cover !== null) {
    if (nextFloat(s.rng) < s.cover) {
      // A defender is first to it: pushed their way, and nobody else gets there.
      let d: Player | null = null;
      for (const p of s.players) if (p.role === 'defender' && (!d || dist(p.x, p.y, k.x, k.y) < dist(d.x, d.y, k.x, k.y))) d = p;
      if (d) {
        d.stun = 0;
        const dx = d.x - b.x, dy = d.y - b.y, l = Math.sqrt(dx * dx + dy * dy) || 1;
        rebound(s, 'parry', (dx / l) * 9, (dy / l) * 9, range(s.rng, 1, 3));
        s.claim = { team: 1, id: d.id, since: s.time }; k.stun = TUNE.parryStun;
        return true;
      }
    } else s.claim = { team: 0, id: -1, since: s.time };
  }
  if (!s.penalty && nextFloat(s.rng) < TUNE.tipBehind) {
    s.event = { kind: 'parry', tick: s.tick };
    k.stun = TUNE.parryStun;
    knock(s, 'behind');
    return true;
  }
  const side = atY < PITCH.width / 2 ? -1 : 1;
  rebound(s, 'parry', -range(s.rng, 5, 10), side * range(s.rng, 1, 6), range(s.rng, 1, 3));
  k.stun = TUNE.parryStun;
  return true;
}

/** The ball has reached the goal line: goal, off the frame, or out. */
function reachLine(s: PlayState, crossY: number) {
  const b = s.ball;
  const inTop = crossY - GOAL.top, inBottom = GOAL.bottom - crossY;
  const fromPost = Math.min(inTop, inBottom); // positive inside the goal
  const inOff = fromPost > 0 && fromPost < TUNE.postInner && nextFloat(s.rng) < TUNE.postIn;
  if (inOff) s.event = { kind: 'post', tick: s.tick };
  if (!inOff && fromPost > -TUNE.postOuter && fromPost < TUNE.postInner) {
    const out = inTop < inBottom ? -1 : 1; // direction away from the goal centre
    b.x = PITCH.length - 0.1; b.y = crossY;
    const k = s.players.find((p) => p.role === 'keeper');
    if (k) k.stun = Math.max(k.stun, TUNE.postStun);
    // Outer edge pushes the ball wide, inner edge squares it across goal.
    const turn = fromPost < 0 ? out : -out;
    return rebound(s, 'post', -b.vx * TUNE.postBounce, turn * range(s.rng, 1, 5), Math.max(0, b.vz * 0.4));
  }
  const goal = fromPost > 0;
  if (goal) b.x = PITCH.length + 1.2;
  finish(s, goal ? 'goal' : s.lastTouch === 1 ? 'corner' : 'out', PITCH.length, crossY);
}

function moveBall(s: PlayState, dt: number) {
  const b = s.ball, k = s.players.find((p) => p.role === 'keeper')!;
  const px = b.x, py = b.y;
  b.age += dt;
  const clearing = s.claim?.team === 1 ? s.players[s.claim.id] : undefined;
  if (clearing) {
    const dx = clearing.x - b.x, dy = clearing.y - b.y, l = Math.sqrt(dx * dx + dy * dy);
    if (l < 1 || s.time - s.claim!.since > 2.5) return finish(s, 'intercepted', b.x, b.y);
    b.vx = (dx / l) * 9; b.vy = (dy / l) * 9;
  }
  pullToTarget(s, dt);
  b.vy += b.bend * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  b.vz -= GRAVITY * dt;
  if (b.z <= 0) {
    b.z = 0;
    b.vz = b.vz < -2 ? -b.vz * 0.35 : 0;
    const drag = Math.max(0, 1 - 1.4 * dt);
    b.vx *= drag; b.vy *= drag;
  }

  if (!k.tried && k.stun <= 0 && !(s.lastTouch === 1 && b.vx > 0)) {
    if (px < k.x && b.x >= k.x) {
      if (keeperSaves(s, k, py + ((b.y - py) * (k.x - px)) / (b.x - px))) return;
    } else if (!b.shot && b.age > 0.25 && dist(k.x, k.y, b.x, b.y) < 1.1) {
      // Gathers a loose ball at their feet.
      if (keeperSaves(s, k, b.y)) return;
    }
  }
  if (b.x >= PITCH.length) return reachLine(s, py + ((b.y - py) * (PITCH.length - px)) / (b.x - px));
  if (b.x < 0 || b.y < 0 || b.y > PITCH.width) return finish(s, s.lastTouch === 1 && b.x >= 0 ? 'throw' : 'out', b.x, b.y);

  if (b.age < 0.1) return;
  const near = s.players
    .filter((p) => p.role !== 'keeper' && p.id !== b.kicker && p.stun <= 0 && !p.tried)
    .map((p) => ({ p, d: dist(p.x, p.y, b.x, b.y) }))
    .sort((m, n) => m.d - n.d || m.p.id - n.p.id);
  if (clearing) return;
  const slow = b.vx * b.vx + b.vy * b.vy < 25;
  for (const { p, d } of near) {
    const locked = p.id === b.target;
    if (s.bicycle && p.id === s.bicycle.id && d < TUNE.controlReach + 0.4) return strikeOverhead(s, p, s.bicycle.quality);
    if (p.team === 0 && !b.shot && d < TUNE.controlReach + (locked ? 0.08 * s.assist : 0)) {
      p.tried = !slow;
      if (slow || nextFloat(s.rng) < 0.86 + 0.013 * p.skill + (locked ? 0.025 * s.assist : 0)) {
        if (s.offside.includes(p.id)) return finish(s, 'offside', p.x, p.y);
        s.lastTouch = 0;
        s.settle = TUNE.firstTouch;
        s.claim = null;
        Object.assign(b, { owner: p.id, target: -1, vx: 0, vy: 0, vz: 0, z: 0, shot: false });
        s.move = null;
        return;
      }
    } else if (p.team === 1 && s.claim?.team !== 0 && !b.safe && d < TUNE.interceptReach) {
      p.tried = !slow;
      const chance = b.shot ? TUNE.blockChance : TUNE.interceptBase + TUNE.interceptPerRating * p.skill - TUNE.interceptPerAttack * s.attack + (p.special === 'reader' ? TUNE.readerBonus : 0);
      if (!slow && nextFloat(s.rng) >= chance) continue;
      if (!slow && nextFloat(s.rng) < (b.shot ? TUNE.handballShot : TUNE.handballPass)) return finish(s, 'handball', p.x, p.y);
      if (b.shot && nextFloat(s.rng) < TUNE.blockBehind) return knock(s, 'behind');
      if (!slow && (b.y < TUNE.touchZone || b.y > PITCH.width - TUNE.touchZone) && nextFloat(s.rng) < TUNE.touchChance) return knock(s, 'touch');
      return finish(s, 'intercepted', b.x, b.y);
    }
  }
  if (s.time > TUNE.hardStop) finish(s, 'intercepted', b.x, b.y);
}

/** Advances the play by one tick. Does nothing once the play has an outcome. */
export function stepPlay(s: PlayState, inputs: readonly PlayInput[]): void {
  if (s.outcome) return;
  for (const i of inputs) if (i.tick === s.tick) applyInput(s, i);
  // A chance at a bicycle kick slows time for a person, never for the computer.
  const chance = s.aimSpeed < 1 && (s.bicycle !== null || bicycleChance(s) !== null);
  const dt = TICK * (s.aim ? s.aimSpeed : chance ? TUNE.bikeSlow : 1);
  s.tick++;
  s.time += dt;
  s.dodgeCooldown = Math.max(0, s.dodgeCooldown - dt);
  s.settle = Math.max(0, s.settle - dt);
  s.slip = Math.max(0, s.slip - dt);
  for (const p of s.players) p.stun = Math.max(0, p.stun - dt);

  moveSupport(s, dt);
  moveDefense(s, dt);
  moveKeeper(s, dt);
  const carrier = s.players[s.ball.owner];
  if (carrier) {
    moveCarrier(s, carrier, dt);
    tryTackles(s, carrier, dt);
  } else moveBall(s, dt);
}
