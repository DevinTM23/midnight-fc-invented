import { describe, expect, it } from 'vitest';
import { createPenalty, createPlay, shotAim, stepPlay, type PlayState } from '../src/index.ts';

const at = (x: number, y: number, seed = 1) => {
  const s = createPlay({ seed, spotX: 50, spotY: y, attack: 7, defense: 5, keeper: 5, assist: 8, offside: false });
  Object.assign(s.players[0]!, { x, y }); Object.assign(s.ball, { x, y });
  for (const p of s.players) if (p.role === 'defender') { p.x = 5; p.y = 3; p.stun = 999; }
  return s;
};
const shoot = (s: PlayState) => stepPlay(s, [{ tick: s.tick, action: 'kick', ...shotAim(s)! }]);

describe('one-button shot', () => {
  it('is always a shot, never a pass, wherever it is allowed', () => {
    for (let x = 72; x <= 100; x += 4) for (let y = 14; y <= 54; y += 5) {
      const s = at(x, y);
      if (!shotAim(s)) continue;
      shoot(s);
      expect(s.ball.shot, `${x},${y}`).toBe(true);
    }
  });
  it('aims at the corner further from the keeper', () => {
    const s = at(90, 34), k = s.players.find((p) => p.role === 'keeper')!;
    k.y = 31; expect(shotAim(s)!.y).toBeGreaterThan(0);
    k.y = 37; expect(shotAim(s)!.y).toBeLessThan(0);
  });
  it('is not on from far out, from a set piece, without an angle or without the ball', () => {
    expect(shotAim(at(60, 34))).toBeNull();
    expect(shotAim(at(104, 5))).toBeNull();
    expect(shotAim(createPlay({ seed: 1, spotX: 90, spotY: 1, attack: 5, defense: 5, restart: 'throw' }))).toBeNull();
    const s = at(90, 34); s.ball.owner = -1;
    expect(shotAim(s)).toBeNull();
  });
  it('works for penalties, and the keeper still stops a fair share', () => {
    let goals = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const s = createPenalty({ seed, spotX: 0, spotY: 0, attack: 6, defense: 5, keeper: 5 });
      shoot(s);
      while (!s.outcome) stepPlay(s, []);
      if (s.outcome!.type === 'goal') goals++;
    }
    console.log('penalty goals /200:', goals);
    expect(goals).toBeGreaterThan(40);
    expect(goals).toBeLessThan(195);
  });
});
