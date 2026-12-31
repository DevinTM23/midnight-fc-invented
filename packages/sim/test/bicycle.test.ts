import { describe, expect, it } from 'vitest';
import { bicycleChance, checksum, createPlay, GOAL, stepPlay, type PlayState } from '../src/index.ts';

/** A cross from the right towards a teammate at (mateX, 34), with nobody else around. */
function cross(seed: number, over: Partial<{ mateX: number; attack: number; keeper: number; power: number }> = {}): PlayState {
  const { mateX = 92, attack = 7, keeper = 5 } = over;
  const s = createPlay({ seed, spotX: 86, spotY: 14, attack, defense: 5, keeper, assist: 5, offside: false });
  for (const p of s.players) if (p.id !== 0 && p.role !== 'keeper') { p.x = 5; p.y = 3; if (p.team === 1) p.stun = 999; }
  const m = s.players[1]!; m.x = mateX; m.y = 34;
  const dx = mateX - s.ball.x, dy = 34 - s.ball.y, d = Math.sqrt(dx * dx + dy * dy), p = over.power ?? (d - 3) / 39;
  stepPlay(s, [{ tick: 0, action: 'kick', x: (dx / d) * p, y: (dy / d) * p }]);
  return s;
}
const press = (s: PlayState) => stepPlay(s, [{ tick: s.tick, action: 'bicycle', x: 0, y: 0 }]);
/** Runs until the chance opens, then waits for the given share of it before pressing. */
function attempt(s: PlayState, late: boolean) {
  while (!s.outcome && s.ball.owner < 0 && !bicycleChance(s)) stepPlay(s, []);
  if (late) while (bicycleChance(s) && !bicycleChance(s)!.perfect) stepPlay(s, []);
  if (!bicycleChance(s)) return false;
  press(s);
  return true;
}
const finish = (s: PlayState) => { while (!s.outcome) stepPlay(s, []); return s.outcome!.type; };

describe('bicycle kick', () => {
  it('turns a cross into a shot when pressed in the window', () => {
    const s = cross(1);
    expect(attempt(s, true)).toBe(true);
    for (let i = 0; i < 60 && s.event?.kind !== 'bicycle' && !s.outcome; i++) stepPlay(s, []);
    expect(s.event?.kind).toBe('bicycle');
    expect(s.ball.shot).toBe(true);
    expect(s.ball.vx).toBeGreaterThan(0);
  });
  it('needs a pass in the air, a teammate near goal, and the right moment', () => {
    expect(bicycleChance(createPlay({ seed: 1, spotX: 90, spotY: 34, attack: 7, defense: 5 }))).toBeNull();
    const far = cross(1, { mateX: 70 }); let seen = false;
    while (!far.outcome && far.ball.owner < 0) { if (bicycleChance(far)) seen = true; stepPlay(far, []); }
    expect(seen).toBe(false);
    const early = cross(1);
    expect(bicycleChance(early)).toBeNull();
    press(early);
    expect(early.bicycle).toBeNull();
  });
  it('good timing scores more than a rushed attempt, but never always', () => {
    const rate = (late: boolean) => { let g = 0, n = 0; for (let seed = 1; seed <= 300; seed++) { const s = cross(seed); if (!attempt(s, late)) continue; n++; if (finish(s) === 'goal') g++; } return { rate: g / n, n }; };
    const good = rate(true), rushed = rate(false);
    console.log(JSON.stringify({ good, rushed }));
    expect(good.n).toBeGreaterThan(200);
    expect(good.rate).toBeGreaterThan(rushed.rate + 0.15);
    expect(good.rate).toBeGreaterThan(0.45);
    expect(good.rate).toBeLessThan(0.9);
  });
  it('better players finish more of them', () => {
    const rate = (attack: number) => { let g = 0; for (let seed = 1; seed <= 300; seed++) { const s = cross(seed, { attack }); if (attempt(s, true) && finish(s) === 'goal') g++; } return g / 300; };
    expect(rate(10)).toBeGreaterThan(rate(2) + 0.08);
  });
  it('is deterministic and always ends', () => {
    const go = () => { const s = cross(7); attempt(s, true); finish(s); return checksum(s); };
    expect(go()).toBe(go());
    expect(GOAL.bottom).toBeGreaterThan(GOAL.top);
  });
});
