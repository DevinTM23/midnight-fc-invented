import { TEAMS, type CompId } from '@pixel-pitch/sim';
import { CLUBS, COUNTRIES } from './grounds.ts';

/** A home ground for every team. Twelve are made by hand here; the rest are read from grounds.ts. */
export type Skin = 'glass' | 'masts' | 'louvers' | 'open' | 'towers' | 'frame' | 'panels' | 'pylons' | 'fins' | 'wave' | 'canopy' | 'skyline'
  | 'stands' | 'bowl' | 'terrace' | 'cable' | 'arches' | 'arcs' | 'lattice' | 'dome' | 'floating' | 'colonnade' | 'eaves' | 'mosaic';
export interface Ground {
  name: string; city: string; country: string; skin: Skin;
  /** Half length, half width, and corner shape: 2 is an ellipse, higher is squarer. */
  size: readonly [number, number]; corner: number;
  tiers: readonly number[]; seats: readonly [string, string]; wall: string; glow: string;
  /** See readTown. */
  town: string; /** Latitude and longitude. */ at: readonly [number, number];
  /** Club color picked out on the walls, and added features: arch, kop, corners, tower, track, palms. */
  trim?: string; extras?: readonly string[];
}
const G: Record<string, Ground> = {
  'London Lanterns': { name: 'Lantern Arena', city: 'London', country: 'England', skin: 'glass', size: [62, 48], corner: 2.3, tiers: [11, 6, 15], seats: ['#c8202c', '#8c1420'], wall: '#8fa0ac', glow: '#ff3a44', town: 'london', at: [51.555, -0.108] },
  'Manchester Jackdaws': { name: 'Jackdaw Lane', city: 'Manchester', country: 'England', skin: 'masts', size: [62, 48], corner: 2.6, tiers: [11, 8, 13], seats: ['#7ab8e6', '#4a86b8'], wall: '#b9c4cc', glow: '#6fc6ff', town: 'manchester', at: [53.483, -2.2] },
  'Madrid Herons': { name: 'Heron Park', city: 'Madrid', country: 'Spain', skin: 'louvers', size: [62, 47], corner: 4, tiers: [12, 10, 12, 10], seats: ['#e8ecf4', '#2b4a9c'], wall: '#c3ccd6', glow: '#ffffff', town: 'madrid', at: [40.453, -3.688] },
  'Barcelona Cranes': { name: 'Crane Lane', city: 'Barcelona', country: 'Spain', skin: 'open', size: [68, 54], corner: 2.2, tiers: [15, 12, 16], seats: ['#8c1d40', '#1f3a86'], wall: '#a79f92', glow: '#ffd23f', town: 'barcelona', at: [41.381, 2.123] },
  'Milan Foxgloves': { name: 'Foxglove Park', city: 'Milan', country: 'Italy', skin: 'towers', size: [62, 49], corner: 6, tiers: [13, 13, 14], seats: ['#2456a8', '#b3263a'], wall: '#b9b4aa', glow: '#ff5340', town: 'milan', at: [45.478, 9.124] },
  'Naples Moonrakers': { name: 'Moonraker Ground', city: 'Naples', country: 'Italy', skin: 'frame', size: [72, 57], corner: 2.1, tiers: [13, 15], seats: ['#27a0e0', '#e4eef4'], wall: '#9a958c', glow: '#39b4ff', town: 'naples', at: [40.828, 14.193] },
  'Munich Cranes': { name: 'Crane Arena', city: 'Munich', country: 'Germany', skin: 'panels', size: [62, 48], corner: 2.6, tiers: [12, 11, 12], seats: ['#c4152c', '#7c0f1e'], wall: '#e01a30', glow: '#ff2038', town: 'munich', at: [48.219, 11.625] },
  'Dortmund Comets': { name: 'Comet Ground', city: 'Dortmund', country: 'Germany', skin: 'pylons', size: [60, 47], corner: 9, tiers: [17, 18], seats: ['#f8dc1a', '#24242a'], wall: '#5a5d63', glow: '#ffe21a', town: 'dortmund', at: [51.493, 7.452] },
  'Paris Moonrakers': { name: 'Moonraker Arena', city: 'Paris', country: 'France', skin: 'fins', size: [61, 47], corner: 3, tiers: [12, 14], seats: ['#1f2f66', '#c8202e'], wall: '#b8b0a2', glow: '#5f7cff', town: 'paris', at: [48.841, 2.253] },
  'Marseille Jackdaws': { name: 'Jackdaw Lane', city: 'Marseille', country: 'France', skin: 'wave', size: [65, 51], corner: 2.4, tiers: [14, 18], seats: ['#f2f6fa', '#39a7dc'], wall: '#eef3f7', glow: '#58c8ff', town: 'marseille', at: [43.27, 5.396] },
  'Miami Herons': { name: 'Heron Park', city: 'Miami', country: 'United States', skin: 'canopy', size: [58, 44], corner: 5, tiers: [14, 8], seats: ['#f4a8c4', '#2a2a30'], wall: '#f0eef0', glow: '#ff7db0', town: 'miami', at: [25.79, -80.26] },
  'Los Angeles Owlets': { name: 'Owlet Arena', city: 'Los Angeles', country: 'United States', skin: 'skyline', size: [57, 43], corner: 7, tiers: [15, 8], seats: ['#2a2a2e', '#c8a84a'], wall: '#37383d', glow: '#e8c04a', town: 'losangeles', at: [34.013, -118.285] },
};
const HOME: Partial<Record<CompId, string>> = { ENG: 'England', ESP: 'Spain', ITA: 'Italy', GER: 'Germany', FRA: 'France', USA: 'United States' };
/** Stand heights, front to back, for a crowd in thousands. */
const tiersFor = (k: number) => (k < 12 ? [6] : k < 24 ? [10] : k < 36 ? [9, 8] : k < 48 ? [11, 10] : k < 64 ? [12, 13] : k < 80 ? [12, 8, 13] : [13, 9, 15]);
/** How strongly colored a shirt is, to choose the lights. */
const vivid = (c: string) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v); };
function read(line: string, nations: boolean): (Ground & { team: number }) | { team: number; like: string } {
  const [who = '', name = '', city = '', build = '', town = '', at = '', more = ''] = line.split('|');
  const team = TEAMS.find((t) => t.name === who && (t.comp === 'NAT') === nations);
  if (!team) throw new Error(`Unknown team ${who}`);
  if (name.startsWith('=')) return { team: team.id, like: name.slice(1) };
  const [skin, seatsK, corner] = build.split(' '), k = Number(seatsK), [lat, lon] = at.split(' ').map(Number) as [number, number], o = Object.fromEntries(more.split(';').filter(Boolean).map((x) => x.split('=') as [string, string])), hex = (v: string) => `#${v}`;
  const extras = o.add?.split(',') ?? [], big = Math.min(1, k / 70), wide = extras.includes('track') ? 10 : 0;
  const seats = (o.seats ? o.seats.split(',').map(hex) : [team.shirt, team.shorts === team.shirt ? '#e4e8ee' : team.shorts]) as [string, string];
  const glow = vivid(seats[0]) >= vivid(seats[1]) ? seats[0] : seats[1];
  return { team: team.id, name, city, country: o.country ?? (nations ? who : HOME[team.comp] ?? ''), skin: skin as Skin, size: [57 + big * 5 + wide, 41 + big * 7 + wide], corner: Number(corner), tiers: tiersFor(k),
    seats, wall: o.wall ? hex(o.wall) : '#aab2ba', glow: vivid(glow) > 40 ? glow : '#dfe8ff', town, at: [lat, lon], trim: o.trim ? hex(o.trim) : glow, extras };
}
const made = Object.entries(G).map(([team, ground]) => ({ team: TEAMS.find((t) => t.name === team && t.comp !== 'NAT')!.id, ...ground }));
const rows = [...CLUBS.split('\n').map((l) => read(l, false)), ...COUNTRIES.split('\n').map((l) => read(l, true))];
const own: (Ground & { team: number })[] = [...made, ...rows.filter((r) => 'name' in r)];
/** Shared grounds: the same building, whoever is at home. */
const shared = rows.flatMap((r) => { if (!('like' in r)) return []; const t = TEAMS.find((x) => x.name === r.like && x.comp !== 'NAT')!; return [{ ...own.find((g) => g.team === t.id)!, team: r.team }]; });
export const GROUNDS = [...own, ...shared];
const BY_TEAM = new Map(GROUNDS.map((g) => [g.team, g]));
export const groundOf = (team: number) => BY_TEAM.get(team);
