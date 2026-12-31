import { describe, expect, it } from 'vitest';
import { TEAMS } from '@pixel-pitch/sim';
import { LAND, LAND_H, LAND_W } from '../src/land.ts';
import { groundOf, GROUNDS } from '../src/stadiums.ts';
import { readTown } from '../src/town3d.ts';

describe('stadiums', () => {
  it('give every team a named ground in a city', () => {
    for (const t of TEAMS) { const g = groundOf(t.id); expect(g?.name && g.city && g.country, t.name).toBeTruthy(); expect(g!.tiers.length).toBeGreaterThan(0); }
    expect(GROUNDS.length).toBe(TEAMS.length);
  });
  it('use looks and landmarks that exist', () => { for (const g of GROUNDS) expect(() => readTown(g.town), g.name).not.toThrow(); });
  it('are pinned on or beside land', () => {
    const land = new Uint8Array(LAND_W * LAND_H); let at = 0, v = 0; for (const r of LAND.split(' ')) { const n = parseInt(r, 36); if (v) land.fill(1, at, at + n); at += n; v ^= 1; }
    // Small islands are missing from the coarse map.
    for (const g of GROUNDS.filter((x) => !['Praia', 'Willemstad'].includes(x.city))) {
      const x = Math.floor(((g.at[1] + 180) / 360) * LAND_W), y = Math.floor(((90 - g.at[0]) / 180) * LAND_H); let near = false;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) near ||= !!land[(y + j) * LAND_W + ((x + i + LAND_W) % LAND_W)];
      expect(near, `${g.name}, ${g.city}`).toBe(true);
    }
  });
  it('are shared where clubs share them', () => { const of = (n: string) => groundOf(TEAMS.find((t) => t.name === n)!.id)!.name; expect(of('Milan Nightjars')).toBe(of('Milan Foxgloves')); expect(of('Rome Lynxes')).toBe(of('Rome Stags')); });
});
