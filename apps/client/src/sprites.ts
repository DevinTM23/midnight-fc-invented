import type { Look } from '@pixel-pitch/sim';

/** Original placeholder art, drawn from text. h hair, s skin, k shirt, w shorts, b boots, d sleeve shade. */
const STAND = ['..hhh..', '..hss..', '..sss..', '.kkkkd.', 'skkkkds', 's.kkd.s', '..www..', '..w.w..', '..s.s..', '..b.b..'];
const RUN_A = ['..hhh..', '..hss..', '..sss..', '.kkkkd.', 'skkkkds', '..kkd.s', '..wwww.', '.ww..s.', '.s...b.', 'b......'];
const RUN_B = ['..hhh..', '..hss..', '..sss..', '.kkkkd.', 's.kkkds', 's.kkd..', '..www..', '..wws..', '..s.b..', '..b....'];
const DOWN = ['.......', '.......', '.......', '.......', '.......', '.......', '.......', 'hh.kkd.', 'hsskkww', 'hh.kkwb'];


/** Upside down in mid-air: boot overhead, back to the ground. */
const BIKE = ['....b..', '....s..', 'b...s..', '.ss.w..', '...www.', '..kkkk.', '..kkkks', '.ss.sss', '....hhs', '....hh.'];

/** Goalkeeper art is larger: G gloves, t jersey band. */
const KEEP_A = ['....hhh....', '....hss....', '....sss....', 'GG.kkkkk.GG', 'GkkktttkkkG', '...ktttk...', '...kkkkk...', '...wwwww...', '...ww.ww...', '...k...k...', '..bb...bb..'];
const KEEP_B = ['...........', '....hhh....', '....hss....', 'GG..sss..GG', 'GkkkkkkkkkG', '...ktttk...', '...ktttk...', '...wwwww...', '..ww...ww..', '..k.....k..', '.bb.....bb.'];
const KEEP_HOLD = ['....hhh....', '....hss....', '....sss....', '...kkkkk...', '..kkkkkkk..', '..kktttkk..', '..kGGGGGk..', '...wwwww...', '...ww.ww...', '...k...k...', '..bb...bb..'];
const KEEP_DIVE = ['.GG...GG.', '.GG...GG.', '..k...k..', '..kk.kk..', '...hhh...', '...hss...', '..kkkkk..', '..ktttk..', '..ktttk..', '..kkkkk..', '...www...', '..ww.ww..', '..k...k..', '..k....k.', '.bb....bb'];

export const SPRITE_W = 7;
export const SPRITE_H = 10;
export interface Kit { shirt: string; shade: string; shorts: string }
export const DEMO_KITS = {
  home: { shirt: '#ffd23f', shade: '#d99a1c', shorts: '#1b2a6b' },
  away: { shirt: '#e8e8f0', shade: '#a9adc4', shorts: '#b3263a' },
  keeper: { shirt: '#ff7ac6', shade: '#c24a92', shorts: '#2b2b3a' },
} as const satisfies Record<string, Kit>;
/** Lightest to darkest, matching Look.skin 1 to 6. */
export const SKIN = ['#f6d3b3', '#e8b88f', '#cf9565', '#a86f45', '#7a4a2c', '#4f2f1d'] as const;
export const HAIR = ['#1b1413', '#4a2c18', '#8a5a2b', '#d9b45a', '#b5532a', '#b9b6b0'] as const;
export const HAIR_NAMES = ['Black', 'Dark brown', 'Light brown', 'Blond', 'Red', 'Grey'] as const;
/** For figures who are nobody in particular. */
export const extra = (n: number): Look => ({ skin: 1 + ((n * 5 + 1) % 6), hair: (n * 7) % 3 });

const cache = new Map<string, HTMLCanvasElement>();
export type Pose = 'stand' | 'runA' | 'runB' | 'down' | 'bike' | 'keepA' | 'keepB' | 'keepHold' | 'keepDive';
const POSES: Record<Pose, string[]> = { stand: STAND, runA: RUN_A, runB: RUN_B, down: DOWN, bike: BIKE, keepA: KEEP_A, keepB: KEEP_B, keepHold: KEEP_HOLD, keepDive: KEEP_DIVE };

export function sprite(k: Kit, look: Look, pose: Pose, flip: boolean): HTMLCanvasElement {
  const key = `${k.shirt}${k.shorts}${look.skin}${look.hair}${pose}${flip}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  const art = POSES[pose], width = art[0]!.length;
  c.width = width; c.height = art.length;
  const g = c.getContext('2d')!;
  const colors: Record<string, string> = {
    h: HAIR[look.hair]!, s: SKIN[look.skin - 1]!, k: k.shirt, d: k.shade, w: k.shorts, b: '#15151c', G: '#ff8a1f', t: k.shade,
  };
  art.forEach((row, y) => [...row].forEach((ch, x) => {
    const fill = colors[ch];
    if (!fill) return;
    g.fillStyle = fill;
    g.fillRect(flip ? width - 1 - x : x, y, 1, 1);
  }));
  cache.set(key, c);
  return c;
}
