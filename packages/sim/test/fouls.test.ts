import { describe, expect, it } from 'vitest';
import { awardAt, botInputs, createBot, createMatch, createPlay, dist, GOAL, nextPlay, playFinished, previewKick, setPieceOf, stepPlay, TUNE, type Outcome, type Side } from '../src/index.ts';
const even: Side = { attack: 6, defense: 6, keeper: 6 }, options = { assist: 3, aimSpeed: 1, offside: true };
const free = (seed: number, x = 80, y = 30) => createPlay({ seed, spotX: x, spotY: y, attack: 8, defense: 6, keeper: 6, restart: 'free', assist: 3 });
describe('fouls and handballs', () => {
  it('give a penalty in the box and a free kick outside it', () => {
    expect(awardAt(95, 34)).toBe('penalty'); expect(awardAt(88, 34)).toBe('free'); expect(awardAt(95, 10)).toBe('free');
    for (const type of ['foul', 'handball'] as const) { expect(setPieceOf({ type, x: 96, y: 30 })).toBe('penalty'); expect(setPieceOf({ type, x: 60, y: 30 })).toBe('free'); }
  });
  it('keep the ball with the side that was fouled, from the same place', () => {
    const m = createMatch(3, [even, even], { halfSeconds: 75, mustWin: false, extraTime: false }), side = m.turn, after = (o: Outcome) => { const s = nextPlay(m, options); s.outcome = o; return playFinished(m, s); };
    expect(after({ type: 'foul', x: 78, y: 25 }).restart).toBe('free'); expect(m.turn).toBe(side);
    const kick = nextPlay(m, options); expect(kick.restart).toBe('free'); expect(kick.ball.x).toBeCloseTo(78); expect(kick.ball.y).toBeCloseTo(25);
    expect(after({ type: 'handball', x: 97, y: 36 }).restart).toBe('penalty');
    const pen = nextPlay(m, options); expect(pen.penalty).toBe(true); pen.outcome = { type: 'goal', x: 105, y: 34 }; playFinished(m, pen);
    expect(m.score[side]).toBe(1); expect(m.pens.taken).toEqual([0, 0]); expect(m.turn).not.toBe(side); expect(m.start.restart).toBeUndefined();
  });
  it('happen now and then, not all the time', () => {
    let fouls = 0, hands = 0, pens = 0; const n = 200;
    for (let i = 0; i < n; i++) { const m = createMatch(i, [even, even], { halfSeconds: 75, mustWin: false, extraTime: false }); for (let k = 0; !m.over; k++) { const s = nextPlay(m, options), b = createBot(i * 50 + k, 6); if (s.penalty) pens++; while (!s.outcome) stepPlay(s, botInputs(b, s)); if (s.outcome.type === 'foul') fouls++; if (s.outcome.type === 'handball') hands++; playFinished(m, s); } }
    console.log({ fouls: fouls / n, hands: hands / n, pens: pens / n });
    expect(fouls / n).toBeGreaterThan(0.5); expect(fouls / n).toBeLessThan(4); expect(hands).toBeGreaterThan(5); expect(pens).toBeGreaterThan(5); expect(pens / n).toBeLessThan(0.8);
  });
});
describe('free kicks', () => {
  it('put a wall the right distance away, between ball and goal, and nobody closer', () => {
    for (let i = 1; i < 60; i++) { const s = free(i, 74 + (i % 12), 14 + (i % 40)), foes = s.players.filter((p) => p.role === 'defender'), gaps = foes.map((d) => dist(d.x, d.y, s.players[0]!.x, s.players[0]!.y)); expect(Math.min(...gaps)).toBeGreaterThan(TUNE.wallDistance - 0.05); expect(gaps.filter((g) => g < 9.7).length).toBeGreaterThanOrEqual(3); for (const p of s.players) { expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(105); expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(68); } }
  });
  it('bend a shot, ending where it was aimed, just as the preview shows', () => {
    const s = free(4, 82, 34), dx = 105 - s.ball.x, dy = GOAL.top + 1.6 - s.ball.y, l = Math.hypot(dx, dy), dots = previewKick(s, (dx / l) * 0.8, (dy / l) * 0.8);
    expect(dots.at(-1)!.y).toBeCloseTo(GOAL.top + 1.6, 0); const mid = dots[5]!, straight = s.ball.y + dy * ((mid.x - s.ball.x) / dx); expect(Math.abs(mid.y - straight)).toBeGreaterThan(0.6);
  });
  it('can be scored directly, but not too easily', () => {
    let goals = 0; const n = 400; for (let i = 0; i < n; i++) { const s = free(i + 1, 80, 30), y = i % 2 ? 30 : 38, dx = 105 - s.ball.x, dy = y - s.ball.y, l = Math.hypot(dx, dy); stepPlay(s, [{ tick: 0, action: 'kick', x: (dx / l) * 0.8, y: (dy / l) * 0.8 }]); for (let k = 0; !s.outcome && k < 400; k++) stepPlay(s, []); if (s.outcome?.type === 'goal') goals++; }
    expect(goals / n).toBeGreaterThan(0.1); expect(goals / n).toBeLessThan(0.45);
  });
});
