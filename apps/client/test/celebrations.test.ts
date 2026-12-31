import { describe, expect, it } from 'vitest';
import { realSquad, TEAMS } from '@pixel-pitch/sim';
import { deal, isShow, SHOW_KINDS, type Deck } from '../src/celebrations.ts';
const all = TEAMS.flatMap((t) => realSquad(t.id)), by = (n: string) => all.find((c) => c.name === n)!;
const goals = (name: string, n: number) => { const deck: Deck = { seen: [], count: 0 }; let s = 7; const random = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: n }, () => deal(deck, by(name), random)); };
describe('celebrations', () => {
  it('never repeat for the same striker until every showpiece has been seen', () => {
    const kinds = goals('Adrian Bergfeld', 26).map((p) => p.kind as string);
    expect(new Set(kinds).size).toBe(kinds.length);
    expect(SHOW_KINDS.every((k) => goals('Adrian Bergfeld', 27).some((p) => p.kind === k))).toBe(true);
  });
  it('are mostly showpieces, and start with one', () => { const list = goals('Adrian Bergfeld', 50); expect(isShow(list[0]!.kind)).toBe(true); expect(list.filter((p) => isShow(p.kind)).length).toBe(30); });
  it('leave out plain knee slides and jumping', () => { const kinds = goals('Adrian Bergfeld', 200).map((p) => p.kind as string); for (const dull of ['slide', 'slides', 'jump', 'bounce', 'huddle']) expect(kinds).not.toContain(dull); });
  it('still bring out a trademark, and never twice running', () => { const kinds = goals('Halvor Sundby', 40).map((p) => p.kind); expect(kinds.filter((k) => k === 'meditate')).toHaveLength(3); kinds.forEach((k, i) => { if (i) expect(k).not.toBe(kinds[i - 1]); }); });
});
