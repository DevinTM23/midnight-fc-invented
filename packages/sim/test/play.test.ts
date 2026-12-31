import { describe, expect, it } from 'vitest';
import { checksum, createPlay, previewKick, stepPlay, type PlayInput, type PlayState } from '../src/index.ts';

const setup = { offside: false, seed: 7, spotX: 50, spotY: 34, attack: 5, defense: 5 };
const LIMIT = 60 * 20;
const act = (s: PlayState, action: PlayInput['action'], x = 0, y = 0): PlayInput => ({ tick: s.tick, action, x, y });
function run(s: PlayState, first: PlayInput[] = []) {
  stepPlay(s, first);
  while (!s.outcome && s.tick < LIMIT) stepPlay(s, []);
  return s;
}
/** Removes defenders so a single mechanic can be tested alone. */
function clearDefense(s: PlayState) {
  for (const p of s.players) if (p.team === 1) { p.x = 5; p.y = 2; p.stun = 999; }
}

describe('play', () => {
  it('is deterministic for the same seed and inputs', () => {
    const go = () => {
      const s = createPlay(setup);
      const sums: number[] = [];
      while (!s.outcome && s.tick < LIMIT) {
        const i = s.tick === 30 ? [act(s, 'aim', 0.5, 0.2)] : s.tick === 60 ? [act(s, 'kick', 0.5, 0.2)] : [];
        stepPlay(s, i);
        sums.push(checksum(s));
      }
      return sums;
    };
    expect(go()).toEqual(go());
  });
  it('changes with the seed', () =>
    expect(checksum(run(createPlay(setup)))).not.toBe(checksum(run(createPlay({ ...setup, seed: 8 })))));
  it('always ends, even with no input', () => {
    for (let seed = 1; seed <= 100; seed++) expect(run(createPlay({ ...setup, seed })).outcome).not.toBeNull();
  });
  it('runs at 20% speed while aiming', () => {
    const a = createPlay(setup), b = createPlay(setup);
    stepPlay(b, [act(b, 'aim', 0.5, 0)]);
    stepPlay(a, []);
    for (let i = 0; i < 9; i++) { stepPlay(a, []); stepPlay(b, []); }
    expect(b.time).toBeCloseTo(a.time * 0.2, 6);
  });
  it('completes a pass to an open teammate', () => {
    const s = createPlay(setup);
    clearDefense(s);
    const c = s.players[s.ball.owner]!, mate = s.players.find((p) => p.team === 0 && p.id !== c.id)!;
    mate.x = c.x + 15; mate.y = c.y;
    stepPlay(s, [act(s, 'kick', 0.3, 0)]);
    for (let i = 0; i < 180 && s.ball.owner < 0 && !s.outcome; i++) stepPlay(s, []);
    expect(s.players[s.ball.owner]?.team).toBe(0);
    expect(s.ball.owner).not.toBe(c.id);
  });
  it('a small pull plays a short pass', () => {
    const s = createPlay(setup);
    clearDefense(s);
    const c = s.players[s.ball.owner]!, end = previewKick(s, 0.06, 0).at(-1)!;
    expect(end.x - c.x).toBeLessThan(7);
    const mate = s.players.find((p) => p.team === 0 && p.id !== c.id)!;
    mate.x = c.x + 5; mate.y = c.y;
    stepPlay(s, [act(s, 'kick', 0.06, 0)]);
    for (let i = 0; i < 120 && s.ball.owner < 0; i++) stepPlay(s, []);
    expect(s.ball.owner).toBe(mate.id);
  });
  it('can be intercepted through a defender', () => {
    let taken = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const s = createPlay({ ...setup, seed, defense: 9 });
      const c = s.players[s.ball.owner]!, d = s.players.find((p) => p.role === 'defender')!;
      d.x = c.x + 5; d.y = c.y;
      if (run(s, [act(s, 'kick', 0.2, 0)]).outcome!.type === 'intercepted') taken++;
    }
    expect(taken).toBeGreaterThan(15);
  });
  it('scores with a shot into an open goal', () => {
    let goals = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = createPlay({ ...setup, seed, spotX: 92 });
      clearDefense(s);
      if (run(s, [act(s, 'kick', 0.5, 0)]).outcome!.type === 'goal') goals++;
    }
    expect(goals).toBeGreaterThan(30);
  });
  it('cancels a tiny kick', () => {
    const s = createPlay(setup), owner = s.ball.owner;
    stepPlay(s, [act(s, 'aim', 0.5, 0)]);
    stepPlay(s, [act(s, 'kick', 0.01, 0.01)]);
    expect(s.ball.owner).toBe(owner);
    expect(s.aim).toBeNull();
  });
  it.each([[NaN, 0], [Infinity, 0], [0, -Infinity]])('ignores a bad vector %s,%s', (x, y) => {
    const s = createPlay(setup), owner = s.ball.owner;
    stepPlay(s, [act(s, 'kick', x, y)]);
    expect(s.ball.owner).toBe(owner);
    expect(Number.isFinite(s.ball.x)).toBe(true);
  });
  it('clamps an oversized kick to full power', () => {
    const a = createPlay(setup), b = createPlay(setup);
    stepPlay(a, [act(a, 'kick', 1, 0)]);
    stepPlay(b, [act(b, 'kick', 50, 0)]);
    expect(checksum(b)).toBe(checksum(a));
  });
  it('gives dodging a cooldown', () => {
    const s = createPlay(setup);
    stepPlay(s, [act(s, 'dodge', 0, 1)]);
    const cd = s.dodgeCooldown;
    stepPlay(s, [act(s, 'dodge', 0, -1)]);
    expect(cd).toBeGreaterThan(0);
    expect(s.dodgeCooldown).toBeLessThan(cd);
  });
  it('moves on every quick tap, but only the first beats a tackle until it recharges', () => {
    const s = createPlay(setup);
    for (const p of s.players) if (p.team === 1) { p.x = 5; p.y = 2; p.stun = 999; }
    const y = () => s.players[0]!.y;
    let before = y();
    stepPlay(s, [act(s, 'dodge', 0, -1)]);
    expect(s.slip).toBeGreaterThan(0);
    for (let tap = 0; tap < 6; tap++) {
      for (let i = 0; i < 6; i++) stepPlay(s, i ? [] : [act(s, 'dodge', 0, -1)]);
      expect(before - y()).toBeGreaterThan(0.7);
      before = y();
    }
    expect(s.slip).toBe(0);
    stepPlay(s, [act(s, 'dodge', 0, 1)]);
    const turned = y(); for (let i = 0; i < 5; i++) stepPlay(s, []);
    expect(y()).toBeGreaterThan(turned);
  });
  it('previews a kick without changing the play', () => {
    const s = createPlay(setup), before = checksum(s);
    expect(previewKick(s, 0.6, 0.1).length).toBeGreaterThan(3);
    expect(checksum(s)).toBe(before);
  });
});

/** A simple player: passes ahead to the most open teammate, shoots when close. */
function scripted(s: PlayState): PlayInput[] {
  if (s.ball.owner < 0 || s.tick % 40 !== 39) return [];
  const c = s.players[s.ball.owner]!;
  const vec = (dx: number, dy: number, power: number) => {
    const l = Math.sqrt(dx * dx + dy * dy) || 1;
    return [act(s, 'kick', (dx / l) * power, (dy / l) * power)];
  };
  if (c.x > 82) return vec(105 - c.x, (s.tick % 80 < 40 ? 29.6 : 38.4) - c.y, 0.6);
  const foes = s.players.filter((p) => p.team === 1);
  const open = s.players.filter((p) => p.team === 0 && p.id !== c.id && p.x > c.x + 2)
    .map((p) => ({ p, gap: Math.min(...foes.map((f) => Math.hypot(f.x - p.x, f.y - p.y))) }))
    .sort((a, b) => b.gap - a.gap)[0];
  if (!open) return [];
  const dx = open.p.x + 3 - c.x, dy = open.p.y - c.y;
  return vec(dx, dy, Math.min(1, Math.max(0.15, (Math.hypot(dx, dy) - 3) / 39)));
}
export function scoringRate(attack: number, defense: number, spotX: number, n = 500) {
  let goals = 0;
  for (let seed = 1; seed <= n; seed++) {
    const s = createPlay({ seed, spotX, spotY: 34, attack, defense });
    while (!s.outcome && s.tick < LIMIT) stepPlay(s, scripted(s));
    if (s.outcome?.type === 'goal') goals++;
  }
  return goals / n;
}
describe('balance', () => {
  it('rewards a better attack', () => {
    const strong = scoringRate(9, 5, 78), weak = scoringRate(3, 5, 78);
    console.log({ strong, weak });
    expect(strong).toBeGreaterThan(weak + 0.03);
    expect(strong).toBeLessThan(0.8);
  });
});
