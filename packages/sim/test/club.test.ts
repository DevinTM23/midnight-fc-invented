import { describe, expect, it } from 'vitest';
import {
  canSpare, clubEleven, clubReward, createClub, DIVISIONS, bidValue, moveOf, offerTick, openPack, ownedKeys, PACKS, parseClub, realSquad, recordClub, sell, sellPrice, takeOffer, teamEleven, train, type PackClub, type PackId,
} from '../src/index.ts';
const legal = (c: PackClub) => { expect(c.lineup).toHaveLength(11); expect(clubEleven(c).attackers.every(Boolean) && clubEleven(c).defenders.every(Boolean)).toBe(true); expect(parseClub(JSON.stringify(c))).toEqual(c); };

describe('pack club', () => {
  it('starts with a full but weak team', () => {
    for (let seed = 1; seed <= 30; seed++) { const c = createClub(seed, 'Test'); expect(c.squad).toHaveLength(14); expect(Math.max(...c.squad.map((p) => p.rating))).toBeLessThanOrEqual(4); expect(new Set(c.squad.map((p) => p.name)).size).toBe(14); legal(c); }
  });
  it('shows odds that add up, and pulls match them', () => {
    for (const id of Object.keys(PACKS) as PackId[]) {
      expect(PACKS[id].odds.reduce((n, o) => n + o.chance, 0)).toBeCloseTo(1, 6);
      const c = createClub(5, 'x'), seen = [0, 0, 0, 0, 0]; let n = 0, kids = 0;
      for (let i = 0; i < 4000; i++) { c.coins = 1000; c.squad.length = 14; for (const p of openPack(c, id)!) { n++; if (p.kid) { kids++; continue; } seen[PACKS[id].odds.findIndex((o) => p.card.rating >= o.from && p.card.rating <= o.to)]!++; } }
      PACKS[id].odds.forEach((o, i) => expect(Math.abs(seen[i]! / n - o.chance), `${id} ${o.from}`).toBeLessThan(0.02));
      expect(kids).toBeGreaterThan(0); expect(kids / n).toBeLessThan(0.03);
    }
  });
  it('sells duplicates on the spot and never lets you own someone twice', () => {
    const c = createClub(2, 'x'); let dupes = 0;
    for (let i = 0; i < 500; i++) { c.coins = 1000; const got = openPack(c, 'gold')!; for (const p of got) if (p.duplicate) { dupes++; expect(p.coins).toBe(sellPrice(p.card)); } if (c.squad.length > 45) { c.squad = c.squad.slice(0, 40); } }
    expect(dupes).toBeGreaterThan(5);
    const real = c.squad.filter((p) => !p.made).map((p) => `${p.name}/${p.nat}`); expect(new Set(real).size).toBe(real.length);
  });
  it('needs coins, and wins pay more higher up', () => {
    const c = createClub(3, 'x'); c.coins = 5; expect(openPack(c, 'bronze')).toBeNull(); expect(c.coins).toBe(5);
    const low = clubReward(c, [1, 0]).coins; c.division = 3; expect(clubReward(c, [1, 0]).coins).toBe(low + 7);
  });
  it('promotes, relegates and stays legal through a long run', () => {
    const c = createClub(4, 'x');
    for (let i = 0; i < 5; i++) recordClub(c, [2, 0]);
    expect(c.division).toBe(DIVISIONS - 1);
    for (let i = 0; i < 5; i++) recordClub(c, [0, 2]);
    expect(c.division).toBe(DIVISIONS);
    for (let i = 0; i < 120; i++) { recordClub(c, i % 4 ? [2, 1] : [0, 1]); while (c.coins > 30 && c.squad.length < 60) openPack(c, 'silver'); legal(c); }
    expect(c.division).toBeLessThan(5);
  });
  it('rejects damaged saves', () => { const c = createClub(1, 'x'); for (const bad of [null, '{', JSON.stringify({ ...c, v: 3 }), JSON.stringify({ ...c, lineup: [] }), JSON.stringify({ ...c, coins: -4 })]) expect(parseClub(bad)).toBeNull(); });
});

describe('selling', () => {
  const rich = () => { const c = createClub(7, 'x'); c.coins = 5000; for (let i = 0; i < 6; i++) openPack(c, 'silver'); return c; };
  it('better and younger players fetch more', () => {
    const p = realSquad(0)[5]!; expect(sellPrice({ ...p, rating: 9, potential: 9 })).toBeGreaterThan(sellPrice({ ...p, rating: 6, potential: 6 }) * 2);
    expect(sellPrice({ ...p, age: 19 })).toBeGreaterThan(sellPrice({ ...p, age: 34 }));
  });
  it('pays, refills the eleven, and never leaves you short', () => {
    const c = rich(), id = c.lineup.find((x) => canSpare(c, x))!, before = c.coins;
    expect(sell(c, id)).toBeGreaterThan(0); expect(c.coins).toBeGreaterThan(before); expect(c.lineup).not.toContain(id); legal(c);
    const s = createClub(8, 'x'), gk = s.squad.find((p) => p.pos === 'GK')!; expect(sell(s, gk.id)).toBe(0);
  });
  it('packs cannot be bought and sold for profit', () => {
    for (const id of Object.keys(PACKS) as PackId[]) { const c = createClub(6, 'x'); let back = 0; const n = 1500; for (let i = 0; i < n; i++) { c.coins = 1000; c.squad.length = 14; back += openPack(c, id)!.reduce((sum, p) => sum + sellPrice(p.card), 0); } console.log(id, (back / n).toFixed(1), 'of', PACKS[id].price); expect(back / n).toBeLessThan(PACKS[id].price * 0.95); }
  });
  it('your players no longer turn out for their old club', () => {
    const c = rich(), p = c.squad.find((x) => !x.made && c.from[x.id] !== undefined)!, e = teamEleven(c.from[p.id]!, ownedKeys(c));
    expect([...e.attackers, ...e.defenders, e.goalie].some((x) => x.name === p.name && x.nat === p.nat)).toBe(false);
  });
  it('wonderkids have a signature move', () => { const c = createClub(9, 'x'); let kid; while (!kid) { c.coins = 1000; c.squad.length = 14; kid = openPack(c, 'gold')!.find((p) => p.kid); } expect(moveOf(kid.card)).not.toBeNull(); expect(train({ ...c, coins: 1000, squad: [kid.card] }, kid.card.id)).toBe(true); });
});

describe('offers', () => {
  const waiting = (seed: number) => { const c = createClub(seed, 'x'); c.coins = 500; for (let i = 0; i < 4; i++) openPack(c, 'silver'); while (!c.offer) offerTick(c); return c; };
  it('pay the price offered, more than selling would, and the player leaves', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const c = waiting(seed), { player: id, price } = c.offer!, had = c.coins, p = c.squad.find((x) => x.id === id)!;
      expect(price).toBeGreaterThan(sellPrice(p));
      expect(takeOffer(c)).toBe(true); expect(c.coins).toBe(had + price); expect(c.squad).not.toContain(p); expect(c.offer).toBeNull(); expect(takeOffer(c)).toBe(false); legal(c);
    }
  });
  it('rise with skill, and superstars get bids too', () => {
    const p = realSquad(0)[3]!, at = (rating: number) => bidValue({ ...p, rating, potential: rating });
    for (let r = 2; r <= 10; r++) expect(at(r)).toBeGreaterThan(at(r - 1));
    expect(at(10)).toBeGreaterThan(at(5) * 4);
    const c = createClub(5, 'x'), star = { ...c.squad.find((x) => x.pos === 'FW')!, id: 7777, name: 'Star', rating: 10, potential: 10 }; c.squad.push(star);
    let bids = 0; for (let i = 0; i < 600; i++) { c.offer = null; offerTick(c); const o = c.offer as { player: number; price: number } | null; if (o?.player === 7777) { bids++; expect(o.price).toBeGreaterThanOrEqual(94); } }
    expect(bids).toBeGreaterThan(5);
  });
  it('saved at the old flat price still load', () => { const c = waiting(8), old = JSON.parse(JSON.stringify(c)); delete old.offer.price; expect(parseClub(JSON.stringify(old))!.offer!.price).toBe(25); });
  it('run out after three matches, and go away if you sell the player yourself', () => {
    const c = waiting(3), first = c.offer!; for (let i = 0; i < 3; i++) offerTick(c); expect(c.offer).not.toBe(first);
    const d = waiting(4); sell(d, d.offer!.player); expect(d.offer).toBeNull(); legal(d);
  });
  it('come now and then, not every match, and saves without one still load', () => {
    const c = createClub(5, 'x'); let n = 0; for (let i = 0; i < 400; i++) { c.offer = null; offerTick(c); if (c.offer) n++; } expect(n / 400).toBeGreaterThan(0.25); expect(n / 400).toBeLessThan(0.45);
    const old = JSON.parse(JSON.stringify(createClub(6, 'x'))); delete old.offer; expect(parseClub(JSON.stringify(old))).not.toBeNull();
    c.offer = { player: 99999, team: 0, left: 2, price: 5 }; expect(parseClub(JSON.stringify(c))).toBeNull();
  });
});
