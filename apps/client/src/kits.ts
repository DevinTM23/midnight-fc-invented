import { sideOf } from './sides.ts';
import type { Kit } from './sprites.ts';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const gap = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const shade = (hex: string) => `#${rgb(hex).map((v) => Math.round(v * 0.74).toString(16).padStart(2, '0')).join('')}`;
const GRASS = '#2f8f49';
const furthest = (from: string[], options: string[]) =>
  options.map((c) => ({ c, d: Math.min(...from.map((f) => gap(f, c))) })).sort((a, b) => b.d - a.d)[0]!.c;

export interface MatchKits { players: [Kit, Kit]; keeper: Kit }
/** Kits for a match. The second team changes when the shirts would be hard to tell apart. */
export function matchKits(home: number, away: number): MatchKits {
  const h = sideOf(home), a = sideOf(away);
  const first = gap(h.shirt, GRASS) < 70 ? '#f4f4f4' : h.shirt;
  const clash = gap(first, a.shirt) < 130 || gap(a.shirt, GRASS) < 70;
  const second = clash ? furthest([first, GRASS], ['#f4f4f4', '#22222c', '#f4d82a', '#d8323c', '#2f6fe0']) : a.shirt;
  const keeper = furthest([first, second, GRASS], ['#ff7ac6', '#f58a1f', '#35d0e0', '#c8f03a']);
  const kit = (shirt: string, shorts: string): Kit => ({ shirt, shade: shade(shirt), shorts });
  return {
    players: [kit(first, h.shorts), kit(second, clash ? '#22222c' : a.shorts)],
    keeper: kit(keeper, '#22222c'),
  };
}
