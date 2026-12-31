import type { PlayState } from './play.ts';

/** Short fingerprint of a play, used to confirm that two devices agree. */
export function checksum(s: PlayState): number {
  let h = 0x811c9dc5 | 0;
  const add = (n: number) => { h = Math.imul(h ^ (Math.floor(n * 1000) | 0), 0x01000193); };
  add(s.tick); add(s.time); add(s.rng.s / 1000);
  const b = s.ball;
  add(b.x); add(b.y); add(b.z); add(b.owner); add(b.target);
  for (const p of s.players) { add(p.x); add(p.y); add(p.stun); }
  return h >>> 0;
}
