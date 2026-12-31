import { describe, expect, it } from 'vitest';
import { askPrice, benchEleven, createBench, createCareer, createMatch, eleven, energy, joinedTo, judgeDeal, listings, makeDeal, matchMinute, MAX_SUBS, myEleven, nextPlay, parseCareer, POSITIONS, realSquad, setShape, SHAPE_IDS, SHAPES, subProblem, substitute, swapIn, swapValue, teamEleven, TEAMS, type Career } from '../src/index.ts';
const id = (n: string) => TEAMS.find((t) => t.name === n && t.comp !== 'NAT')!.id, make = (coins = 500): Career => ({ ...createCareer(5, id('London Lanterns')), coins });
const safe = (c: Career) => { expect(parseCareer(JSON.stringify(c))).not.toBeNull(); expect(new Set(c.lineup).size).toBe(11); expect(c.coins).toBeGreaterThanOrEqual(0); };
describe('formations', () => {
  it('all make a full eleven, with places on the board for everyone', () => {
    for (const s of SHAPE_IDS) { const { need, spots, lanes } = SHAPES[s]; expect(POSITIONS.reduce((n, p) => n + need[p], 0)).toBe(11); for (const p of POSITIONS) expect(spots[p].length).toBe(need[p]); expect(lanes.length).toBe(5);
      const c = make(); if (!setShape(c, s)) continue; const e = myEleven(c); expect(e.attackers.every(Boolean)).toBe(true); expect(e.defenders.every(Boolean)).toBe(true); expect(e.attackers.length).toBe(6); expect(new Set(e.attackers.map((x) => x.id)).size).toBe(6); expect(new Set(e.defenders.map((x) => x.id)).size).toBe(6); safe(c); nextPlay(createMatch(1, [e, e], { halfSeconds: 75, mustWin: false, extraTime: false }), { assist: 3, aimSpeed: 1, offside: true }); }
  });
  it('trade goals for safety', () => { const c = make(), at = (s: keyof typeof SHAPES) => { setShape(c, s); return myEleven(c); }; expect(at('3-4-3').defense).toBeLessThan(at('5-3-2').defense + 1); expect(SHAPES['3-4-3'].tilt).toBeGreaterThan(SHAPES['5-3-2'].tilt); });
  it('keep the usual shape exactly as it was', () => { const s = realSquad(0), e = eleven(s, make().lineup); expect(e.attackers.map((c) => c.pos)).toEqual(['MF', 'FW', 'MF', 'FW', 'FW', 'MF']); expect(e.defenders.map((c) => c.pos)).toEqual(['MF', 'DF', 'DF', 'DF', 'DF', 'MF']); });
  it('only swap like for like', () => { const c = make(), pos = (x: number) => c.squad.find((p) => p.id === x)!.pos, out = c.lineup.find((x) => pos(x) === 'DF')!, spare = (p: string) => c.squad.find((x) => x.pos === p && !c.lineup.includes(x.id))!.id; expect(swapIn(c, out, spare('MF'))).toBe(false); expect(swapIn(c, out, spare('DF'))).toBe(true); safe(c); });
});
describe('substitutions', () => {
  const start = () => { const c = make(); return createBench(c.squad, c.lineup, '4-3-3'); };
  it('bring on fresh legs, five at most, and nobody comes back', () => {
    const b = start(); let done = 0;
    for (const pos of POSITIONS) for (;;) { const out = b.lineup.find((x) => b.squad.find((c) => c.id === x)!.pos === pos && b.since[x] === 0), into = b.squad.find((c) => c.pos === pos && !b.lineup.includes(c.id) && !b.off.includes(c.id)); if (out === undefined || !into) break; if (!substitute(b, out, into.id, 60)) { expect(done).toBe(MAX_SUBS); break; } done++; expect(energy(b, into.id, 60)).toBe(1); }
    expect(done).toBe(MAX_SUBS); expect(new Set(b.lineup).size).toBe(11); const gone = b.off[0]!, same = b.lineup.find((x) => b.squad.find((c) => c.id === x)!.pos === b.squad.find((c) => c.id === gone)!.pos)!; expect(subProblem(b, same, gone)).toBe('off');
  });
  it('matter: tired players lose skill and pace', () => { const b = start(), early = benchEleven(b, 0), late = benchEleven(b, 90); expect(late.attack).toBeLessThan(early.attack - 0.5); expect(late.pace!.attack[0]!).toBeLessThan(early.pace!.attack[0]!); expect(late.skills!.defense.every((n) => n >= 1)).toBe(true); });
  it('count minutes through both halves', () => { const m = createMatch(1, [benchEleven(start(), 0), benchEleven(start(), 0)], { halfSeconds: 80, mustWin: false, extraTime: false }); m.clock = 40; expect(matchMinute(m)).toBeCloseTo(22.5); m.period = 2; expect(matchMinute(m)).toBeCloseTo(67.5); });
});
describe('transfers', () => {
  it('sign a player for coins, who then plays for you and not for them', () => {
    const c = make(), l = listings(c, c.me).filter((x) => x.card.pos === 'FW' && x.price < 200).sort((a, b) => b.price - a.price)[0]!, before = c.coins; const got = makeDeal(c, c.me, { team: l.team, name: l.card.name, nat: l.card.nat }, l.price, [])!;
    expect(got.name).toBe(l.card.name); expect(c.coins).toBe(before - l.price); expect(listings(c, c.me).some((x) => x.card.name === got.name && x.card.nat === got.nat)).toBe(false); safe(c);
  });
  it('refuse too little, more coins than you have, and nonsense', () => {
    const c = make(20), l = listings(c, c.me).find((x) => x.price > 60)!, want = { team: l.team, name: l.card.name, nat: l.card.nat }; for (const n of [l.price - 1, l.price, -5, 1.5, NaN, Infinity]) expect(makeDeal(c, c.me, want, n, [])).toBeNull(); expect(makeDeal(c, c.me, want, 0, [1, 1, 1])).toBeNull(); expect(makeDeal(c, c.me, { ...want, name: 'Nobody' }, 20, [])).toBeNull(); expect(c.coins).toBe(20); safe(c);
  });
  it('swap players, with coins to make up the difference', () => {
    const c = make(300), mine = c.squad.filter((x) => x.pos === 'MF' && !c.lineup.includes(x.id))[0]!, l = listings(c, c.me).find((x) => x.card.pos === 'MF' && x.price > swapValue(mine) + 5 && x.price < swapValue(mine) + 100)!; const need = judgeDeal(c, l, 0, [mine.id]); expect(need.problem).toBe('value'); expect(need.missing).toBe(l.price - swapValue(mine));
    expect(makeDeal(c, c.me, { team: l.team, name: l.card.name, nat: l.card.nat }, need.missing, [mine.id])).not.toBeNull(); expect(c.squad.some((x) => x.id === mine.id)).toBe(false); expect(joinedTo(c, l.team).map((x) => x.name)).toContain(mine.name); safe(c);
    const theirs = teamEleven(l.team, undefined, joinedTo(c, l.team)); expect([...theirs.attackers, ...theirs.defenders].length).toBe(12); expect(listings(c, c.me).some((x) => x.card.name === mine.name && x.team === l.team)).toBe(true);
  });
  it('never leave you short of a position, and cannot be used to make money', () => {
    const c = make(9999), keepers = c.squad.filter((x) => x.pos === 'GK').map((x) => x.id), l = listings(c, c.me).find((x) => x.card.pos === 'FW')!; expect(judgeDeal(c, l, 9999, keepers).problem).toBe('short');
    for (const x of listings(c, c.me).slice(0, 400)) expect(askPrice(x.card)).toBeGreaterThan(swapValue(x.card));
  });
});
