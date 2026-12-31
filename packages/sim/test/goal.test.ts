import { describe, expect, it } from 'vitest';
import { checksum, createPlay, GOAL, stepPlay, type PlayState } from '../src/index.ts';

const make = (seed: number, keeper = 5) => {
  const s = createPlay({ seed, spotX: 88, spotY: 34, attack: 5, defense: 5, keeper });
  for (const p of s.players) if (p.role !== 'keeper' && p.id !== 0) { p.x = 5; p.y = 2; if (p.team === 1) p.stun = 999; }
  return s;
};
/** Sends a ball straight at a spot on the goal line. */
function fire(s: PlayState, y: number, z: number) {
  Object.assign(s.ball, { x: 104, y, z, vx: 24, vy: 0, vz: 0, owner: -1, kicker: 0, target: -1, shot: true, age: 0.2 });
  s.players.find((p) => p.role === 'keeper')!.stun = 999;
  for (let i = 0; i < 4 && !s.event && !s.outcome; i++) stepPlay(s, []);
}

describe('goal frame', () => {
  it.each([['top post', GOAL.top - 0.1, 1], ['bottom post', GOAL.bottom + 0.1, 1]])('%s sends the ball back into play', (_n, y, z) => {
    const s = make(1);
    fire(s, y, z);
    expect(s.event?.kind).toBe('post');
    expect(s.outcome).toBeNull();
    expect(s.ball.vx).toBeLessThan(0);
    expect(s.ball.x).toBeLessThan(105);
    expect(s.ball.shot).toBe(false);
  });
  it('is solid wherever the ball visibly touches it', () => {
    for (const edge of [GOAL.top, GOAL.bottom]) for (const off of [-0.6, -0.4, -0.2]) for (let seed = 1; seed <= 10; seed++) {
      const s = make(seed); fire(s, edge === GOAL.top ? edge + off : edge - off, 0.5);
      expect(s.event?.kind, `${edge} ${off}`).toBe('post'); expect(s.outcome).toBeNull();
    }
  });
  it('sends some in off the inside of the post, and a lively rebound out', () => {
    let inOff = 0, back = 0, kept = 0;
    for (let seed = 1; seed <= 200; seed++) { const s = make(seed); fire(s, GOAL.top + 0.3, 0.5); expect(s.event?.kind).toBe('post'); if (s.outcome?.type === 'goal') inOff++; else { back++; expect(s.ball.vx).toBeLessThan(-12); if (s.players.find((p) => p.role === 'keeper')!.stun > 0) kept++; } }
    expect(inOff).toBeGreaterThan(40); expect(back).toBeGreaterThan(90); expect(kept).toBe(back);
  });
  it('clean shots score, wide shots go out, and height never matters', () => {
    const at = (y: number, z: number) => { const s = make(1); fire(s, y, z); return s.outcome?.type; };
    expect(at(34, 1)).toBe('goal');
    expect(at(GOAL.top - 1, 1)).toBe('out');
    expect(at(34, 9)).toBe('goal');
  });
  it('the shooter can reach their own rebound, and a rebound always resolves', () => {
    let regained = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = make(seed);
      fire(s, GOAL.top - 0.1, 0.5);
      while (!s.outcome && s.tick < 1200) { stepPlay(s, []); if (s.ball.owner >= 0) { regained++; break; } }
      expect(s.outcome !== null || s.ball.owner >= 0).toBe(true);
    }
    expect(regained).toBeGreaterThan(0);
  });
});

describe('goalkeeper', () => {
  function shots(keeper: number, n = 400) {
    const r = { goal: 0, caught: 0, parried: 0 };
    for (let seed = 1; seed <= n; seed++) {
      const s = make(seed, keeper);
      const dy = (seed % 2 ? GOAL.top + 0.9 : GOAL.bottom - 0.9) - 34, l = Math.sqrt(17 * 17 + dy * dy);
      stepPlay(s, [{ tick: 0, action: 'kick', x: (17 / l) * 0.6, y: (dy / l) * 0.6 }]);
      while (!s.outcome && !s.event && s.tick < 1200) stepPlay(s, []);
      if (s.event?.kind === 'parry') r.parried++;
      else if (s.outcome?.type === 'saved') r.caught++;
      else if (s.outcome?.type === 'goal') r.goal++;
    }
    return r;
  }
  it('saves more as ability rises, with both catches and parries', () => {
    const low = shots(1), mid = shots(5), high = shots(10);
    console.log(JSON.stringify({ low, mid, high }));
    const saves = (r: typeof low) => r.caught + r.parried;
    expect(saves(mid)).toBeGreaterThan(saves(low) + 40);
    expect(saves(high)).toBeGreaterThan(saves(mid) + 40);
    expect(mid.caught).toBeGreaterThan(0);
    expect(mid.parried).toBeGreaterThan(0);
    expect(low.goal).toBeGreaterThan(0);
    expect(high.goal).toBeGreaterThan(0);
  });
  it('comes off the line as the ball gets close, and rushes a carrier in the box', () => {
    const s = make(3, 6), k = s.players.find((p) => p.role === 'keeper')!;
    s.players[0]!.x = 92; s.ball.x = 92.5;
    const start = k.x;
    for (let i = 0; i < 40 && !s.outcome; i++) stepPlay(s, []);
    expect(k.x).toBeLessThan(start - 1.5);
    let smothered = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const p = make(seed, 6);
      while (!p.outcome) stepPlay(p, []);
      if (p.outcome.type === 'saved') smothered++;
    }
    expect(smothered).toBeGreaterThan(20);
  });
  it('leaves a parried ball live and the keeper briefly down', () => {
    for (let seed = 1; seed < 200; seed++) {
      const s = make(seed, 8);
      stepPlay(s, [{ tick: 0, action: 'kick', x: 0.6, y: 0.05 }]);
      while (!s.outcome && !s.event) stepPlay(s, []);
      if (s.event?.kind !== 'parry' || s.ball.vx > 0) continue; // tipped behind for a corner
      expect(s.outcome).toBeNull();
      expect(s.ball.vx).toBeLessThan(0);
      expect(s.players.find((p) => p.role === 'keeper')!.stun).toBeGreaterThan(0);
      return;
    }
    throw new Error('no parry seen');
  });
  it('has 75% of parries cleared by the defense when they cover for their keeper', () => {
    let parries = 0, cleared = 0; const other: Record<string, number> = {};
    for (let seed = 1; parries < 4000; seed++) {
      const s = createPlay({ seed, spotX: 86, spotY: 28 + (seed % 13), attack: 7, defense: 5, keeper: 7, offside: false, cover: 0.75 }), dy = (seed % 2 ? GOAL.top + 1.4 : GOAL.bottom - 1.4) - s.ball.y, dx = 105 - s.ball.x, l = Math.sqrt(dx * dx + dy * dy);
      stepPlay(s, [{ tick: 0, action: 'kick', x: (dx / l) * 0.7, y: (dy / l) * 0.7 }]);
      while (!s.outcome && s.event?.kind !== 'parry') stepPlay(s, []);
      if (s.event?.kind !== 'parry') continue;
      parries++;
      while (!s.outcome && s.ball.owner < 0) stepPlay(s, []);
      if (s.outcome?.type === 'intercepted') cleared++; else { const o = s.outcome?.type ?? 'attackers'; other[o] = (other[o] ?? 0) + 1; }
    }
    console.log(JSON.stringify({ cleared: cleared / parries, other }));
    expect(cleared / parries).toBeGreaterThan(0.72); expect(cleared / parries).toBeLessThan(0.78);
  });
  it('limits bad ability values and stays deterministic', () => {
    const base = { seed: 1, spotX: 50, spotY: 34, attack: 5, defense: 7 };
    expect(createPlay({ ...base, keeper: 99 }).keeper).toBe(10);
    expect(createPlay({ ...base, keeper: NaN }).keeper).toBe(7);
    const go = () => { const s = make(9); stepPlay(s, [{ tick: 0, action: 'kick', x: 0.6, y: 0.1 }]); while (!s.outcome && s.tick < 1200) stepPlay(s, []); return checksum(s); };
    expect(go()).toBe(go());
  });
});
