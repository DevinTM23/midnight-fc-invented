import { clamp, dist, offsideLine, type Player, type PlayState } from './play.ts';
import { GOAL, GRAVITY, PITCH, TUNE } from './tuning.ts';

/** Moves towards a point with a little inertia, so turns look like running. */
function runTo(p: Player, x: number, y: number, base: number, dt: number) {
  const speed = base + TUNE.pace * (p.pace - 5);
  const d = dist(p.x, p.y, x, y);
  const want = d < 0.3 ? 0 : Math.min(speed, d * 4);
  const tx = d > 0 ? ((x - p.x) / d) * want : 0, ty = d > 0 ? ((y - p.y) / d) * want : 0;
  const ease = Math.min(1, 7 * dt);
  p.vx += (tx - p.vx) * ease;
  p.vy += (ty - p.vy) * ease;
  p.x = clamp(p.x + p.vx * dt, 0.5, 104.5);
  p.y = clamp(p.y + p.vy * dt, 0.5, PITCH.width - 0.5);
}

/** Where a kicked ball can be met: its landing spot, or just ahead once rolling. */
function meetingPoint(s: PlayState) {
  const b = s.ball;
  const t = b.z > 0.05 ? (b.vz + Math.sqrt(b.vz * b.vz + 2 * GRAVITY * b.z)) / GRAVITY : 0.35;
  return { x: clamp(b.x + b.vx * t, 1, 104), y: clamp(b.y + b.vy * t, 1, PITCH.width - 1) };
}

const nearestTo = (list: Player[], x: number, y: number) =>
  list.slice().sort((a, b) => dist(a.x, a.y, x, y) - dist(b.x, b.y, x, y) || a.id - b.id);

export function moveSupport(s: PlayState, dt: number) {
  if (s.restart) return;
  const line = s.offsideOn && s.ball.owner >= 0 ? offsideLine(s) : 98;
  const mates = s.players.filter((p) => p.role === 'attacker' && p.id !== s.ball.owner);
  const speed = TUNE.runSpeed + 0.1 * s.attack;
  let chaser: Player | undefined;
  if (s.ball.owner < 0 && !s.ball.shot) {
    const m = meetingPoint(s);
    chaser = mates.find((p) => p.id === s.ball.target) ?? nearestTo(mates.filter((p) => p.id !== s.ball.kicker), m.x, m.y)[0];
    if (chaser) runTo(chaser, m.x, m.y, speed + 1, dt);
  }
  for (const p of mates) {
    if (p === chaser) continue;
    // Runs stretch forward over time, then hold at the edge of the six-yard box.
    // They also hold the offside line until the ball is played.
    // Each now and then goes a step early, so the pass has to be timed.
    const beat = s.time * 0.4 + p.id * 0.37, early = beat - Math.floor(beat) > 0.72 ? 1.4 : -0.6;
    const x = Math.min(s.ball.x + p.laneX + Math.min(s.time, 5) * 1.2, 98, line + early);
    const squeeze = s.ball.x > 75 ? 0.6 : 1;
    const y = clamp(s.ball.y + p.laneY * squeeze, 3, PITCH.width - 3);
    runTo(p, x, y, speed, dt);
  }
}

export function moveDefense(s: PlayState, dt: number) {
  if (s.restart) return;
  const line = s.players.filter((p) => p.role === 'defender' && p.stun <= 0);
  const speed = TUNE.defenderSpeed + TUNE.defenderPerRating * s.defense;
  const busy = new Set<number>();
  const carrier = s.players[s.ball.owner];
  if (carrier) {
    const [first, second] = nearestTo(line, carrier.x + 1.5, carrier.y);
    const boost = s.time > TUNE.pressureFrom ? 2 : 0;
    if (first) { runTo(first, carrier.x + carrier.vx * 0.2, carrier.y, speed + boost, dt); busy.add(first.id); }
    if (second) {
      // Cover the straight line between the ball and the goal.
      const gx = PITCH.length - carrier.x, gy = PITCH.width / 2 - carrier.y;
      const gl = Math.sqrt(gx * gx + gy * gy) || 1, back = Math.min(5, gl * 0.5);
      runTo(second, carrier.x + (gx / gl) * back, carrier.y + (gy / gl) * back, speed, dt);
      busy.add(second.id);
    }
  } else {
    const m = meetingPoint(s);
    const first = s.claim?.team === 1 ? line.find((d) => d.id === s.claim!.id) : undefined;
    if (first) { runTo(first, s.ball.x, s.ball.y, speed + 1.5, dt); busy.add(first.id); }
    for (const d of nearestTo(line.filter((d) => d !== first), m.x, m.y).slice(0, 2)) { runTo(d, m.x, m.y, speed, dt); busy.add(d.id); }
  }
  for (const d of line) {
    if (busy.has(d.id)) continue;
    const m = s.players[d.mark]!;
    runTo(d, Math.min(m.x + 2.8, 103), m.y + (PITCH.width / 2 - m.y) * 0.08, speed, dt);
  }
}

export function moveKeeper(s: PlayState, dt: number) {
  const k = s.players.find((p) => p.role === 'keeper')!;
  if (k.stun > 0) return;
  const b = s.ball, speed = TUNE.keeperSpeed + TUNE.keeperSpeedPer * s.keeper;
  if (b.shot && b.owner < 0) {
    if (b.age < TUNE.keeperReaction - TUNE.keeperReactionPer * s.keeper + (b.bend ? TUNE.curlerFool : 0) || b.vx <= 0) return;
    const crossY = b.y + (b.vy / b.vx) * (k.x - b.x);
    const slide = (TUNE.keeperSlide + TUNE.keeperSlidePer * s.keeper) * dt;
    const step = clamp(crossY - k.y, -slide, slide);
    k.y += step; k.vy = dt > 0 ? step / dt : 0;
    return;
  }
  if (s.penalty || s.restart) return;
  const carrier = s.players[b.owner];
  if (carrier && carrier.x > 88 && dist(carrier.x, carrier.y, k.x, k.y) < TUNE.keeperRush) {
    runTo(k, carrier.x + 0.6, carrier.y, speed + 1.5, dt);
    return;
  }
  // Stand on the line from the ball to the middle of the goal, further out as the ball gets closer.
  const away = Math.max(2, PITCH.length - b.x);
  const out = Math.min(1.4 + clamp((40 - away) * 0.15, 0, TUNE.keeperOut), away * 0.6);
  const y = PITCH.width / 2 + ((b.y - PITCH.width / 2) * out) / away;
  runTo(k, PITCH.length - out, clamp(y, GOAL.top, GOAL.bottom), speed, dt);
}
