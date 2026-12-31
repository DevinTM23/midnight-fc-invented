import { describe, expect, it } from 'vitest';
import { checksum, createPlay, passTarget, previewKick, stepPlay, type PlayState } from '../src/index.ts';

const base = { offside: false, seed: 3, spotX: 45, spotY: 34, attack: 5, defense: 5 };
/** One teammate 18 m ahead; everyone else far away. */
function lone(assist: number, seed = 3): { s: PlayState; mate: number } {
  const s = createPlay({ ...base, seed, assist });
  for (const p of s.players) if (p.id !== 0) { p.x = 3; p.y = 3; p.stun = p.team === 1 ? 999 : 0; }
  const m = s.players[1]!;
  m.x = s.ball.x + 18; m.y = 34;
  return { s, mate: m.id };
}
const off = { x: 0.385, y: 0.073 }; // lands about 3.4 m wide of the teammate

describe('pass magnet', () => {
  it('locks on when the aim lands inside the circle', () => {
    const { s, mate } = lone(4);
    expect(passTarget(s, off.x, off.y)).toBe(mate);
    const end = previewKick(s, off.x, off.y).at(-1)!;
    expect(Math.abs(end.y - 34)).toBeLessThan(0.5);
  });
  it('does nothing when off or when the aim is outside the circle', () => {
    expect(passTarget(lone(0).s, off.x, off.y)).toBe(-1);
    expect(passTarget(lone(4).s, 0.2, 0.2)).toBe(-1);
  });
  it('completes more slightly wide passes than with the magnet off', () => {
    const rate = (assist: number) => {
      let n = 0;
      for (let seed = 1; seed <= 100; seed++) {
        const { s, mate } = lone(assist, seed);
        stepPlay(s, [{ tick: 0, action: 'kick', ...off }]);
        for (let i = 0; i < 75 && s.ball.owner < 0 && !s.outcome; i++) stepPlay(s, []);
        if (s.ball.owner === mate) n++;
      }
      return n;
    };
    const on = rate(5), none = rate(0);
    expect(on).toBeGreaterThan(90);
    expect(on).toBeGreaterThan(none);
  });
  it('still lets a defender in the way intercept', () => {
    let cut = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const { s } = lone(8, seed);
      const d = s.players.find((p) => p.role === 'defender')!;
      d.x = s.ball.x + 4; d.y = 34; d.stun = 0;
      stepPlay(s, [{ tick: 0, action: 'kick', x: 0.25, y: 0 }]);
      while (s.ball.owner < 0 && !s.outcome) stepPlay(s, []);
      if (s.outcome?.type === 'intercepted') cut++;
    }
    expect(cut).toBeGreaterThan(5);
  });
  it('does not turn a full shot into a pass', () => {
    const s = createPlay({ ...base, spotX: 88, assist: 8 });
    expect(passTarget(s, 0.6, 0)).toBe(-1);
  });
  it('limits bad settings and stays deterministic', () => {
    expect(createPlay({ ...base, assist: NaN }).assist).toBe(0);
    expect(createPlay({ ...base, assist: 999 }).assist).toBe(3.5);
    expect(createPlay({ ...base, aimSpeed: 0 }).aimSpeed).toBe(0.05);
    const go = () => { const { s } = lone(5); stepPlay(s, [{ tick: 0, action: 'kick', ...off }]); for (let i = 0; i < 60; i++) stepPlay(s, []); return checksum(s); };
    expect(go()).toBe(go());
  });
});
