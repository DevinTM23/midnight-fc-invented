import { describe, expect, it } from 'vitest';
import {
  botInputs, clockText, createBot, createMatch, createRng, matchWinner, nextFloat, nextPlay, playFinished, stepPlay,
  type Match, type MatchRules, type Side,
} from '../src/index.ts';

const even: Side = { attack: 5, defense: 5, keeper: 5 };
const rules: MatchRules = { halfSeconds: 75, mustWin: false, extraTime: false };
const options = { assist: 3, aimSpeed: 1, offside: true };
function playOut(m: Match, seed: number) {
  const rng = createRng(seed), periods: number[] = [], attacks = [0, 0], restarts = { corner: 0, throw: 0, free: 0, penalty: 0 }, ends: Record<string, number> = {};
  let plays = 0;
  while (!m.over) {
    if (++plays > 500) throw new Error('match never ends');
    const s = nextPlay(m, options), bot = createBot(Math.floor(nextFloat(rng) * 1e9), m.sides[m.turn].attack);
    while (!s.outcome) stepPlay(s, botInputs(bot, s));
    const r = playFinished(m, s);
    if (r.restart) { restarts[r.restart]++; continue; }
    attacks[r.side]!++;
    ends[s.outcome!.type] = (ends[s.outcome!.type] ?? 0) + 1;
    if (r.ended) periods.push(r.ended);
  }
  return { periods, attacks, restarts, ends };
}

describe('match', () => {
  it('plays two halves and may end level in a group match', () => {
    let draws = 0;
    for (let i = 0; i < 40; i++) {
      const m = createMatch(i, [even, even], rules);
      expect(playOut(m, i).periods).toEqual([1, 2]);
      if (matchWinner(m) === null) draws++;
    }
    expect(draws).toBeGreaterThan(0);
  });
  it('always finds a winner when it must', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 80; i++) {
      const m = createMatch(i, [even, even], { ...rules, mustWin: true, extraTime: i % 2 === 0 });
      const { periods } = playOut(m, i);
      expect(matchWinner(m)).not.toBeNull();
      seen.add(periods.join(''));
      if (i % 2) expect(periods).not.toContain(3);
    }
    expect([...seen].some((p) => p.endsWith('5'))).toBe(true);
    expect([...seen].some((p) => p.includes('34'))).toBe(true);
  });
  it('stops a shootout as soon as it is decided', () => {
    const m = createMatch(1, [even, even], { ...rules, mustWin: true });
    Object.assign(m, { period: 5, turn: 0 });
    m.pens = { taken: [3, 3], scored: [3, 0] };
    expect(m.over).toBe(false);
    const s = nextPlay(m, options);
    expect(s.players).toHaveLength(2);
    s.outcome = { type: 'goal', x: 105, y: 34 };
    playFinished(m, s);
    expect(m.over).toBe(true);
    expect(matchWinner(m)).toBe(0);
  });
  it('covers for the player\'s own keeper only', () => {
    const m = createMatch(1, [even, even], rules);
    m.turn = 1; expect(nextPlay(m, options).cover).toBe(0.75);
    m.turn = 0; expect(nextPlay(m, options).cover).toBeNull();
  });
  it('shows stoppage time past the end of a half', () => {
    const m = createMatch(1, [even, even], rules);
    expect(clockText(m)).toBe("0'");
    m.clock = 37.5; expect(clockText(m)).toBe("22'");
    m.clock = 78; expect(clockText(m)).toBe("45+2'");
  });
  it('gives soccer-like scores, shares possession and favours the better team', () => {
    let goals = 0, wins = 0, a = 0, b = 0, corners = 0, throws = 0, offsides = 0;
    const n = 150, strong: Side = { attack: 7, defense: 7, keeper: 6 }, weak: Side = { attack: 4, defense: 4, keeper: 4 };
    for (let i = 0; i < n; i++) {
      const m = createMatch(i, [even, even], rules), r = playOut(m, i);
      goals += m.score[0] + m.score[1]; corners += r.restarts.corner; throws += r.restarts.throw; offsides += r.ends.offside ?? 0; a += r.attacks[0]!; b += r.attacks[1]!;
      const u = createMatch(i, [strong, weak], rules); playOut(u, i);
      if (matchWinner(u) === 0) wins++;
    }
    console.log(JSON.stringify({ goalsPerMatch: goals / n, attacksEach: a / n, strongWins: wins / n, corners: corners / n, throws: throws / n, offsides: offsides / n }));
    expect(corners / n).toBeGreaterThan(0.4);
    expect(throws / n).toBeGreaterThan(0.2);
    expect(offsides / n).toBeGreaterThan(0.05);
    expect(offsides / n).toBeLessThan(2);
    expect(goals / n).toBeGreaterThan(1.5);
    expect(goals / n).toBeLessThan(5);
    expect(Math.abs(a - b) / n).toBeLessThan(0.6);
    expect(wins / n).toBeGreaterThan(0.55);
    expect(wins / n).toBeLessThan(0.97);
  });
});
