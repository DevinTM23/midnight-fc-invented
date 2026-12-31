import { describe, expect, it } from 'vitest';
import { createCup, cupMatch, CUP_SIZES, parseCup, recordResult, roundCount, roundName, standings, TEAMS, winnerOf, type Cup, type CupRules } from '../src/index.ts';

const rules: CupRules = { name: 'Test Cup', size: 8, format: 'knockout', draw: 'random', halfSeconds: 75, extraTime: true };
const playAll = (cup: Cup, score: [number, number]) => {
  let n = 0;
  while (cup.champion === null) { recordResult(cup, score, null); if (++n > 20) throw new Error('never ends'); }
  return n;
};
describe.each(['knockout', 'groups'] as const)('%s cup', (format) => {
  it.each(CUP_SIZES)('size %i: winning every match wins the cup', (size) => {
    for (const draw of ['random', 'seeded'] as const) {
      const cup = createCup(size, { ...rules, size, format, draw }, 3, [5, 6]);
      expect(new Set(cup.teams).size).toBe(size);
      expect(cup.teams).toEqual(expect.arrayContaining([3, 5, 6]));
      const rounds = roundCount(cup);
      expect(playAll(cup, [3, 0])).toBe(rounds);
      expect(cup.champion).toBe(3);
      expect(roundName(cup, rounds - 1)).toBe('Final');
      const expected = format === 'knockout' ? size - 1 : (size / 4) * 6 + size / 2 - 1;
      expect(cup.matches).toHaveLength(expected);
      expect(cup.matches.every((m) => m.score)).toBe(true);
    }
  });
  it.each(CUP_SIZES)('size %i: losing still crowns someone else', (size) => {
    const cup = createCup(9, { ...rules, size, format }, 0, []);
    playAll(cup, [0, 4]);
    expect(cup.champion).not.toBe(0);
    expect(cup.champion).not.toBeNull();
  });
});

describe('cup rules', () => {
  it('needs penalties to settle a level knockout match, but allows a group draw', () => {
    const ko = createCup(1, rules, 0, []);
    expect(() => recordResult(ko, [1, 1], null)).toThrow();
    const m = cupMatch(ko)!;
    recordResult(ko, [1, 1], [4, 2]);
    expect(winnerOf(m)).toBe(0);
    const g = createCup(1, { ...rules, format: 'groups' }, 0, []);
    recordResult(g, [1, 1], null);
    expect(standings(g, g.groups.findIndex((x) => x.includes(0))).find((r) => r.team === 0)!.points).toBe(1);
  });
  it('orders a group by points, then goal difference, goals, and head to head', () => {
    const cup = createCup(1, { ...rules, size: 4, format: 'groups' }, 0, []);
    const [a, b, c, d] = cup.groups[0]! as [number, number, number, number];
    const set = (x: number, y: number, s: [number, number]) => {
      const m = cup.matches.find((q) => (q.a === x && q.b === y) || (q.a === y && q.b === x))!;
      m.score = m.a === x ? s : [s[1], s[0]];
    };
    set(a, b, [0, 1]); set(c, d, [0, 0]); set(a, c, [2, 1]); set(b, d, [1, 2]); set(a, d, [1, 1]); set(b, c, [1, 1]);
    // d 5 points; a and b both 4 points, 3-3; b beat a.
    expect(standings(cup, 0).map((r) => r.team)).toEqual([d, b, a, c]);
  });
  it('keeps the two strongest teams apart until the final when seeded', () => {
    const cup = createCup(4, { ...rules, draw: 'seeded' }, 0, []);
    const total = (id: number) => TEAMS[id]!.attack + TEAMS[id]!.defense + TEAMS[id]!.keeper;
    const best = cup.teams.slice().sort((x, y) => total(y) - total(x)).slice(0, 1)[0]!;
    const first = cup.matches.filter((m) => m.round === 0);
    expect([first[0]!.a, first[0]!.b].map(total)).toContain(total(best));
  });
  it('survives saving, and rejects damaged saves', () => {
    const cup = createCup(2, { ...rules, format: 'groups' }, 0, []);
    recordResult(cup, [2, 1], null);
    expect(parseCup(JSON.stringify(cup))).toEqual(cup);
    for (const bad of [null, '', '{', '{}', '[]', JSON.stringify({ ...cup, v: 2 }), JSON.stringify({ ...cup, me: 99 }), JSON.stringify({ ...cup, matches: [] })])
      expect(parseCup(bad)).toBeNull();
  });
});
