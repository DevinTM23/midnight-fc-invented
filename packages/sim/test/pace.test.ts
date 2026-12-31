import { describe, expect, it } from 'vitest';
import { checksum, createPlay, stepPlay, type PlayState } from '../src/index.ts';

const base = { seed: 3, spotX: 30, spotY: 34, attack: 5, defense: 5, offside: false };
const paces = (a: number, d = 5) => ({ attack: Array(6).fill(a) as number[], defense: Array(6).fill(d) as number[] });
const alone = (s: PlayState) => { for (const p of s.players) if (p.team === 1) { p.x = 2; p.y = 2; p.stun = 999; } return s; };
const after = (pace: number, input?: 'sprint') => {
  const s = alone(createPlay({ ...base, pace: paces(pace) }));
  stepPlay(s, input ? [{ tick: 0, action: 'dodge', x: 1, y: 0 }] : []);
  for (let i = 0; i < 60; i++) stepPlay(s, []);
  return s.players[0]!.x;
};
describe('pace', () => {
  it('makes a quick player cover more ground, dribbling and sprinting', () => {
    expect(after(10) - after(3)).toBeGreaterThan(0.8);
    expect(after(10, 'sprint') - after(3, 'sprint')).toBeGreaterThan(1.2);
  });
  it('lets a quick runner beat a slower one to the same place', () => {
    const s = alone(createPlay({ ...base, pace: { attack: [5, 10, 3, 5, 5, 5], defense: Array(6).fill(5) } }));
    const [, fast, slow] = s.players;
    for (const p of [fast!, slow!]) { p.x = 20; p.laneX = 40; p.vx = 0; }
    for (let i = 0; i < 120; i++) stepPlay(s, []);
    expect(fast!.x - slow!.x).toBeGreaterThan(2);
  });
  it('lets quick defenders close down sooner', () => {
    const gap = (d: number) => { const s = createPlay({ ...base, pace: paces(5, d) }), p = s.players.find((q) => q.role === 'defender')!; p.x = 50; p.y = 34; for (let i = 0; i < 40; i++) stepPlay(s, []); return p.x - s.players[0]!.x; };
    expect(gap(10)).toBeLessThan(gap(3) - 0.5);
  });
  it('changes nothing for average pace, and ignores bad values', () => {
    const run = (pace?: ReturnType<typeof paces>) => { const s = createPlay({ ...base, pace }); for (let i = 0; i < 100; i++) stepPlay(s, []); return checksum(s); };
    expect(run(paces(5))).toBe(run());
    expect(createPlay({ ...base, pace: paces(99) }).players[0]!.pace).toBe(10);
    expect(createPlay({ ...base, pace: paces(NaN) }).players[0]!.pace).toBe(5);
  });
});
