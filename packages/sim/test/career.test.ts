import { describe, expect, it } from 'vitest';
import {
  careerMatch, CHAMPIONS_FIELD, COMPS, createCareer, createCup, isKnockout, leagueTable, matchReward, myMatches, nextSeason, parseCareer, position,
  recordCareer, recordResult, reward, roundCount, SEASON_MATCHES, standings, TEAMS, teamsIn, type Career,
} from '../src/index.ts';

const id = (name: string, nat = false) => TEAMS.find((t) => t.name === name && (t.comp === 'NAT') === nat)!.id;
const finish = (c: Career, score: [number, number]) => { let n = 0; while (c.stage !== 'done') { recordCareer(c, score, null); if (++n > 40) throw new Error('stuck'); } return n; };

describe('teams', () => {
  it('has the expected leagues, valid ratings and colors', () => {
    expect(COMPS.map((c) => teamsIn(c.id).length)).toEqual([20, 20, 20, 18, 18, 30, 15, 67]);
    for (const t of TEAMS) {
      expect([t.attack, t.defense, t.keeper].every((n) => n >= 1 && n <= 10), t.name).toBe(true);
      expect(t.shirt + t.shorts, t.name).toMatch(/^#[0-9a-f]{6}#[0-9a-f]{6}$/);
      expect(t.short, t.name).toHaveLength(3);
    }
    for (const c of COMPS) expect(new Set(teamsIn(c.id).map((t) => t.short)).size).toBe(teamsIn(c.id).length);
    expect(new Set(CHAMPIONS_FIELD).size).toBe(36);
  });
});

describe('season', () => {
  it.each(['London Lanterns', 'Munich Cranes', 'Miami Herons'])('%s: ten different opponents, five or so at home', (name) => {
    const c = createCareer(3, id(name)), m = myMatches(c);
    expect(m).toHaveLength(SEASON_MATCHES);
    expect(new Set(m.map((x) => x.opponent)).size).toBe(10);
    const home = m.filter((x) => x.home).length;
    expect(home).toBeGreaterThanOrEqual(3); expect(home).toBeLessThanOrEqual(7);
    for (let r = 0; r < 10; r++) {
      const teams = c.league.fixtures.filter((f) => f.round === r).flatMap((f) => [f.a, f.b]);
      expect(new Set(teams).size).toBe(c.league.teams.length);
    }
  });
  it('countries play five opponents home and away', () => {
    const m = myMatches(createCareer(3, id('Japan', true)));
    for (const o of new Set(m.map((x) => x.opponent))) expect(m.filter((x) => x.opponent === o).map((x) => x.home).sort()).toEqual([false, true]);
  });
  it.each([['London Lanterns', false, 'Crown Cup'], ['Miami Herons', false, 'Star Cup'], ['Japan', true, 'Globe Cup']] as const)(
    '%s winning everything lifts the right cup, then starts again', (name, nat, cup) => {
      const c = createCareer(5, id(name, nat));
      const matches = finish(c, [3, 0]);
      expect(c.cup!.rules.name).toBe(cup);
      expect(c.trophies.map((t) => t.name)).toContain(cup);
      expect(c.record).toEqual({ won: matches, drawn: 0, lost: 0 });
      nextSeason(c);
      expect(c).toMatchObject({ season: 2, stage: 'league', cup: null });
      expect(careerMatch(c)).not.toBeNull();
    });
  it('clubs get offers for players, countries do not', () => {
    const seen = (n: string, nat = false) => { let k = 0; for (let s = 1; s <= 12; s++) { const c = createCareer(s, id(n, nat)); for (let i = 0; i < 9; i++) { recordCareer(c, [1, 0], null); if (c.offer) { k++; expect(c.offer.team).not.toBe(c.me); } } } return k; };
    expect(seen('London Embers')).toBeGreaterThan(5);
    expect(seen('Japan', true)).toBe(0);
  });
  it('topping the league pays 40 coins, and only then', () => {
    const last = (score: [number, number]) => { const c = createCareer(5, id('London Lanterns')); for (let i = 0; i < 9; i++) recordCareer(c, [3, 0], null); if (score[0] === 0) for (const f of c.league.fixtures) if (f.score && (f.a === c.me || f.b === c.me)) f.score = f.a === c.me ? [0, 5] : [5, 0]; const pay = matchReward(c, careerMatch(c)!.opponent, score, null).coins, had = c.coins; recordCareer(c, score, null); return { extra: c.coins - had - pay, place: position(c) }; };
    expect(last([3, 0])).toEqual({ extra: 40, place: 1 });
    expect(last([0, 5]).extra).toBe(0);
  });
  it('losing every match misses out on a cup', () => {
    const c = createCareer(5, id('London Lanterns'));
    expect(finish(c, [0, 5])).toBe(10);
    expect(position(c)).toBeGreaterThan(15);
    expect(c.cup).toBeNull();
  });
  it('maps finishing places to cups', () => {
    const a = id('London Lanterns');
    expect([1, 4, 5, 7, 8].map((p) => reward(a, p))).toEqual(['Crown Cup', 'Crown Cup', 'Shield Cup', 'Shield Cup', null]);
  });
  it('every pickable team can finish a season and be saved at any point', () => {
    for (const t of TEAMS.filter((x) => x.comp !== 'EUR')) {
      const c = createCareer(t.id, t.id);
      let i = 0;
      while (c.stage !== 'done') {
        recordCareer(c, i % 3 === 2 && !careerMatch(c)!.mustWin ? [1, 1] : [2, 1], null);
        if (++i % 6 === 0) expect(parseCareer(JSON.stringify(c)), t.name).toEqual(c);
      }
      expect(leagueTable(c).every((r) => r.played === 10)).toBe(true);
    }
  });
  it('rejects damaged saves', () => {
    const c = createCareer(1, id('London Lanterns'));
    for (const bad of [null, '{', '{}', JSON.stringify({ ...c, v: 9 }), JSON.stringify({ ...c, me: 9999 }), JSON.stringify({ ...c, stage: 'cup' })])
      expect(parseCareer(bad)).toBeNull();
  });
});

describe('big tournaments', () => {
  const rules = { name: 'x', halfSeconds: 75, extraTime: true, draw: 'seeded' as const };
  const nations = teamsIn('NAT').map((t) => t.id);
  it('Globe Cup: 12 groups, 32 go through, nobody meets a group rival first', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const cup = createCup(seed, { ...rules, size: 48, format: 'groups' }, nations[0]!, [], nations);
      expect(cup.groups).toHaveLength(12);
      while (cup.champion === null) recordResult(cup, [0, 6], null);
      const first = cup.matches.filter((m) => m.round === 3);
      expect(first).toHaveLength(16);
      expect(new Set(first.flatMap((m) => [m.a, m.b])).size).toBe(32);
      for (const m of first) expect(cup.groups.some((g) => g.includes(m.a) && g.includes(m.b))).toBe(false);
      for (let g = 0; g < 12; g++) for (const r of standings(cup, g).slice(0, 2)) expect(first.some((m) => m.a === r.team || m.b === r.team)).toBe(true);
    }
  });
  it('Crown Cup: four different opponents, top eight skip the play-off', () => {
    const cup = createCup(2, { ...rules, size: 36, format: 'league' }, CHAMPIONS_FIELD[0]!, CHAMPIONS_FIELD);
    while (cup.champion === null) recordResult(cup, [0, 6], null);
    const table = standings(cup, 0);
    expect(table.every((r) => r.played === 4)).toBe(true);
    const opening = cup.matches.filter((m) => !isKnockout(cup, m.round));
    expect(new Set(opening.map((m) => [m.a, m.b].sort((x, y) => x - y).join())).size).toBe(72);
    const playoff = cup.matches.filter((m) => m.round === 4).flatMap((m) => [m.a, m.b]);
    const last16 = cup.matches.filter((m) => m.round === 5).flatMap((m) => [m.a, m.b]);
    expect(new Set(playoff)).toEqual(new Set(table.slice(8, 24).map((r) => r.team)));
    for (const r of table.slice(0, 8)) expect(last16).toContain(r.team);
    expect(new Set(last16).size).toBe(16);
    expect(roundCount(cup)).toBe(9);
  });
});
