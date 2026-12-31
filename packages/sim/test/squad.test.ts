import { describe, expect, it } from 'vitest';
import {
  createCareer, eleven, matchReward, myEleven, nextSeason, parseCareer, potentialRange, realSquad, recordCareer, sell, SCOUT_COST, scout, shortName, sign, signCost, start,
  TEAMS, teamEleven, train, trainCost, type Career,
} from '../src/index.ts';
const id = (n: string, nat = false) => TEAMS.find((t) => t.name === n && (t.comp === 'NAT') === nat)!.id;

describe('real squads', () => {
  it('every team has a full eleven with sensible players', () => {
    for (const t of TEAMS) {
      const s = realSquad(t.id), e = teamEleven(t.id);
      expect(s.length, t.name).toBeGreaterThanOrEqual(13);
      expect(e.attackers.every(Boolean) && e.defenders.every(Boolean) && !!e.goalie, t.name).toBe(true);
      for (const p of s) { expect(p.age, `${t.name} ${p.name}`).toBeGreaterThanOrEqual(15); expect(p.age, p.name).toBeLessThan(48); expect(p.name).not.toMatch(/[[\]{}<>|]/); }
      expect(Math.abs(e.attack - t.attack), t.name).toBeLessThan(1.6);
      expect(Math.abs(e.defense - t.defense), t.name).toBeLessThan(1.6);
    }
  });
  it('has the star players at their clubs', () => {
    const names = (t: number) => realSquad(t).map((p) => p.name);
    expect(names(id('London Lanterns'))).toContain('Stanley Shawcross');
    expect(names(id('Miami Herons'))).toContain('Ramiro Corrales');
    expect(names(id('Barcelona Cranes'))).toContain('Octavio Quintana');
  });
  it('shortens names for the pitch', () => {
    expect(['Alfie Redfern', 'Piet van Dorn', 'Luc De Bray', 'Han Ji-woo', 'Caio Júnior', 'Tito', 'Bram de Wit'].map(shortName))
      .toEqual(['Redfern', 'van Dorn', 'De Bray', 'Han', 'Caio', 'Tito', 'de Wit']);
  });
});

describe('coins', () => {
  const c = createCareer(1, id('London Embers'));
  const win = (opp: string, level = 0) => matchReward(c, id(opp), [2, 0], null, level).coins;
  it('pay more for harder wins', () => {
    expect(win('Manchester Jackdaws')).toBeGreaterThan(win('Liverpool Drummers'));
    expect(win('Liverpool Drummers')).toBeGreaterThanOrEqual(win('Hull Larks'));
    expect(win('Liverpool Drummers', 2)).toBe(win('Liverpool Drummers') + 4);
    expect(win('Hull Larks')).toBeGreaterThan(matchReward(c, id('Manchester Jackdaws'), [1, 1], null).coins);
    expect(matchReward(c, id('Hull Larks'), [0, 1], null).coins).toBe(1);
  });
  it('are added when a result is saved, and the reasons add up', () => {
    const d = createCareer(1, id('London Embers')), before = d.coins;
    recordCareer(d, [1, 0], null);
    expect(d.coins).toBeGreaterThan(before + 4);
    const r = matchReward(c, id('Manchester Jackdaws'), [2, 0], null, 1);
    expect(r.why.reduce((n, w) => n + parseInt(w, 10), 0)).toBe(r.coins);
  });
});

describe('scouting and training', () => {
  const rich = (): Career => { const c = createCareer(4, id('London Embers')); c.coins = 500; return c; };
  it('finds three made-up youngsters with room to grow, now and then a gem', () => {
    const c = rich(); let gems = 0; c.coins = 100000;
    for (let i = 0; i < 200; i++) {
      expect(scout(c)).toBe(true);
      expect(c.prospects).toHaveLength(3);
      for (const p of c.prospects) {
        expect(p.made && p.age <= 20 && p.potential >= p.rating).toBe(true);
        const [lo, hi] = potentialRange(p); expect(lo <= p.potential && p.potential <= hi).toBe(true);
        if (p.potential >= 8) gems++;
      }
    }
    expect(gems).toBeGreaterThan(10); expect(gems).toBeLessThan(200);
  });
  it('costs coins to scout, sign and train, and stops at full potential', () => {
    const c = rich();
    scout(c); expect(c.coins).toBe(500 - SCOUT_COST);
    const p = c.prospects[0]!, cost = signCost(p), had = c.coins;
    expect(sign(c, p.id)).toBe(true); expect(c.coins).toBe(had - cost); expect(c.squad).toContain(p);
    while (p.rating < p.potential) { const x = c.coins, t = trainCost(p); c.coins = Math.max(x, t); const y = c.coins; expect(train(c, p.id)).toBe(true); expect(c.coins).toBe(y - t); }
    expect(train(c, p.id)).toBe(false);
    c.coins = 0;
    expect([scout(c), sign(c, c.prospects[0]!.id)]).toEqual([false, false]);
  });
  it('swaps the eleven by position and a better player lifts the team', () => {
    const c = rich(), bench = c.squad.find((p) => p.pos === 'FW' && !c.lineup.includes(p.id))!, before = myEleven(c).attack;
    bench.rating = bench.potential = 10;
    expect(start(c, bench.id)).toBe(true);
    expect(c.lineup).toHaveLength(11);
    expect(myEleven(c).attack).toBeGreaterThan(before);
    expect(sell(c, bench.id)).toBeGreaterThan(0);
    expect(c.lineup).toHaveLength(11);
  });
  it('survives many seasons of ageing and saving', () => {
    const c = rich();
    for (let i = 0; i < 25; i++) {
      while (c.stage !== 'done') recordCareer(c, [2, 1], null);
      nextSeason(c);
      expect(eleven(c.squad, c.lineup).attackers.every(Boolean)).toBe(true);
      expect(parseCareer(JSON.stringify(c))).toEqual(c);
    }
  });
  it('gives older saves their real squad', () => {
    const { coins, squad, lineup, prospects, nextId, ...old } = createCareer(1, 0);
    const c = parseCareer(JSON.stringify({ ...old, v: 1 }))!;
    expect(c.squad.length).toBeGreaterThan(12); expect(c.v).toBe(2);
  });
});

describe('pace of real players', () => {
  const pace = (n: string) => { for (const t of TEAMS) { const p = realSquad(t.id).find((c) => c.name === n); if (p) return p.pace; } return undefined; };
  it('follows measured top speeds', () => {
    expect(pace('Thibault Boisvert')).toBe(10);
    expect(pace('Daan Aalders')).toBe(10);
    expect(pace('Halvor Sundby')).toBeGreaterThanOrEqual(9);
    expect(pace('Alfie Birchall')).toBeLessThanOrEqual(5);
    expect(pace('Ramiro Corrales')).toBeLessThanOrEqual(4);
    expect(pace('Dieter Birkholz')).toBeLessThanOrEqual(3);
  });
  it('is the same for club and country', () => {
    const at = (team: number) => realSquad(team).find((c) => c.name === 'Thibault Boisvert')?.pace;
    expect(at(id('France', true))).toBe(at(id('Madrid Herons')));
  });
  it('reaches the match engine and older saves', () => {
    const c = createCareer(1, id('Madrid Herons'));
    expect(myEleven(c).pace!.attack).toContain(10);
    const old = JSON.parse(JSON.stringify(c)); for (const p of old.squad) delete p.pace;
    expect(parseCareer(JSON.stringify(old))!.squad.find((p) => p.name === 'Thibault Boisvert')!.pace).toBe(10);
  });
});
