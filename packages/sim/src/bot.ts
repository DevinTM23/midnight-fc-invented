import { clamp, dist, isOffside, specialReady, type PlayInput, type PlayState } from './play.ts';
import { createRng, nextFloat, range, type Rng } from './rng.ts';
import { PITCH, TUNE } from './tuning.ts';

/** Plays an attack for the computer, using the same inputs a person would. */
export interface Bot { rng: Rng; skill: number; owner: number; wait: number }

export const createBot = (seed: number, skill: number): Bot => ({ rng: createRng(seed), skill, owner: -1, wait: 0 });

export function botInputs(bot: Bot, s: PlayState): PlayInput[] {
  const c = s.players[s.ball.owner];
  if (!c) { bot.owner = -1; return []; }
  if (bot.owner !== c.id) {
    bot.owner = c.id;
    bot.wait = Math.floor(range(bot.rng, 30, 70) - bot.skill * 1.5) + (s.penalty || s.restart ? 40 : 0);
  }
  const act = (action: PlayInput['action'], x: number, y: number): PlayInput[] => [{ tick: s.tick, action, x, y }];
  const kick = (dx: number, dy: number, power: number) => {
    const l = Math.sqrt(dx * dx + dy * dy) || 1;
    return act('kick', (dx / l) * power, (dy / l) * power);
  };
  const foes = s.players.filter((p) => p.team === 1 && p.stun <= 0);
  const near = foes.find((p) => dist(p.x, p.y, c.x, c.y) < 1.9);
  if (near && !s.penalty && !s.restart && s.dodgeCooldown <= 0 && nextFloat(bot.rng) < 0.015 + 0.006 * bot.skill)
    return act('dodge', 0, near.y > c.y ? -1 : 1);
  // Now and then the computer's stars show what they can do too.
  const special = specialReady(s);
  if (special && nextFloat(bot.rng) < (near || special.move === 'curler' || special.move === 'rocket' ? 0.02 : 0.004)) return act('special', 0, 0);
  if (--bot.wait > 0) return [];

  const slop = (11 - bot.skill) * 0.2;
  const canShoot = s.restart === 'free' ? PITCH.length - c.x < TUNE.shotDistance - 2 && Math.abs(c.y - PITCH.width / 2) < 20 && nextFloat(bot.rng) < 0.75 : c.x > 90 || (c.x > 79 && nextFloat(bot.rng) < 0.45);
  if (s.penalty || (canShoot && (!s.restart || s.restart === 'free'))) {
    const side = nextFloat(bot.rng) < 0.5 ? -1 : 1;
    const y = PITCH.width / 2 + side * range(bot.rng, 2.6, 4.9) + range(bot.rng, -slop, slop);
    return kick(PITCH.length - s.ball.x, y - s.ball.y, range(bot.rng, 0.45, 0.85));
  }
  const watchful = nextFloat(bot.rng) < 0.45 + 0.05 * bot.skill;
  let best: { x: number; y: number } | null = null, top = 3;
  for (const p of s.players) {
    if (p.team !== 0 || p.id === c.id || (!s.restart && p.x < c.x + 1) || (watchful && isOffside(s, p))) continue;
    let gap = 12;
    for (const f of foes) gap = Math.min(gap, dist(f.x, f.y, p.x, p.y));
    const score = gap + (s.restart ? 3 : 0) + (p.x - c.x) * (s.restart === 'corner' ? 0 : 0.12) + range(bot.rng, 0, 2);
    if ((gap > 1.8 || s.restart) && score > top) { top = score; best = { x: p.x + p.vx * 0.6, y: p.y + p.vy * 0.6 }; }
  }
  if (!best) { bot.wait = 14; return []; }
  const dx = best.x - s.ball.x, dy = best.y + range(bot.rng, -slop, slop) * 1.5 - s.ball.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  return kick(dx, dy, clamp((d - TUNE.passMin) / TUNE.passRange, 0.05, 1));
}
