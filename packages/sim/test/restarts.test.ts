import { describe, expect, it } from 'vitest';
import { createPlay, isOffside, offsideLine, stepPlay, type PlayState } from '../src/index.ts';

const base = { seed: 4, spotX: 60, spotY: 34, attack: 5, defense: 5 };
/** One teammate ahead of a single defensive line at x = 80. */
function lineUp(mateX: number, offside = true): PlayState {
  const s = createPlay({ ...base, offside });
  for (const p of s.players) {
    if (p.role === 'defender') { p.x = 80; p.y = 3 + p.id; p.stun = 999; }
    else if (p.role === 'attacker' && p.id > 1) { p.x = 30; p.y = 60; }
  }
  Object.assign(s.players[1]!, { x: mateX, y: 34 });
  s.players.at(-1)!.stun = 999;
  return s;
}
const passTo = (s: PlayState) => {
  const d = s.players[1]!.x - s.ball.x;
  stepPlay(s, [{ tick: s.tick, action: 'kick', x: Math.max(0.05, (d - 3) / 39), y: 0 }]);
  for (let i = 0; i < 200 && !s.outcome && s.ball.owner < 0; i++) stepPlay(s, []);
};

describe('offside', () => {
  it('is given when a teammate behind the last defender receives the ball', () => {
    const s = lineUp(84);
    expect(offsideLine(s)).toBe(80);
    expect(isOffside(s, s.players[1]!)).toBe(true);
    passTo(s);
    expect(s.outcome?.type).toBe('offside');
  });
  it('is not given when level, in their own half, or when switched off', () => {
    expect(isOffside(lineUp(80), lineUp(80).players[1]!)).toBe(false);
    const own = createPlay({ ...base, spotX: 20 });
    for (const p of own.players) if (p.team === 1) p.x = 30;
    own.players[1]!.x = 50;
    expect(isOffside(own, own.players[1]!)).toBe(false);
    const off = lineUp(84, false);
    passTo(off);
    expect(off.outcome?.type).not.toBe('offside');
  });
  it('runners hold the line until the ball is played', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = createPlay({ ...base, seed });
      let late = 0;
      for (let i = 0; i < 90 && !s.outcome; i++) { stepPlay(s, []); if (i > 30 && s.players.some((p) => isOffside(s, p))) late++; }
      expect(late).toBeLessThan(45);
    }
  });
});

describe('corners and throw-ins', () => {
  const out = (y: number, x: number, vx: number, vy: number, lastTouch: 0 | 1) => {
    const s = createPlay(base);
    s.players.forEach((p) => { p.stun = 999; p.tried = true; });
    Object.assign(s.ball, { x, y, vx, vy, owner: -1, age: 1 });
    s.lastTouch = lastTouch;
    while (!s.outcome) stepPlay(s, []);
    return s.outcome.type;
  };
  it('depend on who touched the ball last', () => {
    expect(out(10, 103, 20, 0, 1)).toBe('corner');
    expect(out(10, 103, 20, 0, 0)).toBe('out');
    expect(out(1, 60, 0, -20, 1)).toBe('throw');
    expect(out(67, 60, 0, 20, 0)).toBe('out');
  });
  it.each([['corner', 5], ['corner', 60], ['throw', 5], ['throw', 60]] as const)('%s from y=%i waits for the taker and cannot be tackled', (restart, spotY) => {
    const s = createPlay({ ...base, spotX: 70, spotY, restart });
    const at = { ...s.players[0]! };
    for (let i = 0; i < 300; i++) stepPlay(s, []);
    expect(s.outcome).toBeNull();
    expect(s.players[0]).toMatchObject({ x: at.x, y: at.y });
    expect(at.y < 34).toBe(spotY < 34);
    if (restart === 'corner') expect(s.players.slice(1, 6).every((p) => p.x > 80)).toBe(true);
  });
  it('can be passed into the box with no offside, and always finish', () => {
    let received = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const s = createPlay({ ...base, seed, spotY: 5, restart: 'corner', assist: 5 });
      const m = s.players[1]!, dx = m.x - s.ball.x, dy = m.y - s.ball.y, d = Math.sqrt(dx * dx + dy * dy), p = (d - 3) / 39;
      stepPlay(s, [{ tick: 0, action: 'kick', x: (dx / d) * p, y: (dy / d) * p }]);
      while (!s.outcome) { stepPlay(s, []); if (s.ball.owner >= 0) { received++; break; } }
      expect(s.outcome?.type).not.toBe('offside');
    }
    expect(received).toBeGreaterThan(20);
  });
  it('throw-ins travel less far than kicks', () => {
    const far = (restart?: 'throw') => {
      const s = createPlay({ ...base, spotY: 0, restart });
      s.players.slice(1).forEach((p) => { p.x = 3; p.y = 60; p.stun = 999; });
      stepPlay(s, [{ tick: 0, action: 'kick', x: 0, y: 1 }]);
      for (let i = 0; i < 40; i++) stepPlay(s, []);
      return s.ball.y;
    };
    expect(far('throw')).toBeLessThan(far() - 3);
  });
});
